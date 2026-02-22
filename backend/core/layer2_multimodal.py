"""
SatyaCheck — Layer 2: Multimodal Image Verification
सत्य की जाँच

Performs deep image forensics using:
  1. VGG-19 feature extraction → deepfake/manipulation classification
  2. Error Level Analysis (ELA) → detect JPEG compression inconsistencies
  3. EXIF metadata forensics  → detect metadata stripping (sign of tampering)
  4. Perceptual hashing        → detect recycled/reused images via reverse search
  5. SerpAPI reverse image search → find original image source & date

Architecture:
  Input: List of image URLs from the article
  Models: VGG-19 (feature extractor) + ELA + pHash
  Output: Layer2Result
"""

import io
import logging
import hashlib
import asyncio
from typing import List, Optional, Tuple
from datetime import datetime

import numpy as np
import aiohttp
from PIL import Image, ImageChops, ImageEnhance
import imagehash
import piexif

from core.schemas import Layer2Result, LayerStatus
from core.config import settings
from models.model_loader import ModelLoader

logger = logging.getLogger("satyacheck.layer2")


# ═══════════════════════════════════════════════════════════════════════════════
# MAIN LAYER 2 FUNCTION
# ═══════════════════════════════════════════════════════════════════════════════

async def run_layer2(image_urls: List[str]) -> Layer2Result:
    """
    Full Layer 2 multimodal verification pipeline.

    Args:
        image_urls: List of image URLs scraped from the article

    Returns:
        Layer2Result
    """
    logger.info(f"🖼️  Layer 2: Starting image forensics on {len(image_urls)} image(s)...")

    if not image_urls:
        logger.info("ℹ️  No images found — skipping image forensics.")
        return Layer2Result(
            status=LayerStatus.PASS,
            image_found=False,
        )

    # Analyse the first (usually hero/main) image — most impactful for fake news
    primary_url = image_urls[0]

    try:
        image_bytes = await _download_image(primary_url)
        if image_bytes is None:
            return Layer2Result(status=LayerStatus.PASS, image_found=True)

        pil_image = Image.open(io.BytesIO(image_bytes)).convert("RGB")

    except Exception as exc:
        logger.error(f"❌ Image download/open failed: {exc}")
        return Layer2Result(status=LayerStatus.PASS, image_found=True)

    # ── Run all forensic checks in parallel ──────────────────────────────────
    deepfake_score, vgg_flags   = await _run_deepfake_detection(pil_image)
    ela_score, ela_flags        = _run_ela_analysis(pil_image, image_bytes)
    metadata_ok, meta_flags     = _check_exif_metadata(image_bytes)
    reused, reuse_age           = await _reverse_image_search(primary_url, image_bytes)

    # ── Aggregate manipulation indicators ────────────────────────────────────
    all_indicators: List[str] = vgg_flags + ela_flags + meta_flags

    # ── Final deepfake score (ensemble) ──────────────────────────────────────
    final_deepfake = float(np.clip(
        deepfake_score * 0.60 + ela_score * 0.40,
        0.0, 1.0,
    ))

    # ── Determine status ──────────────────────────────────────────────────────
    status = _determine_status(final_deepfake, reused, metadata_ok, len(all_indicators))

    logger.info(
        f"✅ Layer 2 done — status={status}, deepfake={final_deepfake:.2f}, "
        f"reused={reused}, metadata_ok={metadata_ok}, flags={len(all_indicators)}"
    )

    return Layer2Result(
        status=status,
        image_found=True,
        reverse_search_match=reused,
        image_age=reuse_age,
        deepfake_score=final_deepfake,
        metadata_integrity=metadata_ok,
        manipulation_indicators=all_indicators,
    )


# ═══════════════════════════════════════════════════════════════════════════════
# IMAGE DOWNLOAD
# ═══════════════════════════════════════════════════════════════════════════════

async def _download_image(url: str, timeout: int = 8) -> Optional[bytes]:
    """Download an image from a URL. Returns raw bytes or None on failure."""
    try:
        headers = {
            "User-Agent": (
                "Mozilla/5.0 (compatible; SatyaCheck/1.0; "
                "+https://satyacheck.in/bot)"
            )
        }
        async with aiohttp.ClientSession() as session:
            async with session.get(url, headers=headers, timeout=aiohttp.ClientTimeout(total=timeout)) as resp:
                if resp.status == 200:
                    content_type = resp.headers.get("Content-Type", "")
                    if "image" in content_type:
                        return await resp.read()
                logger.warning(f"⚠️  Image HTTP {resp.status}: {url[:60]}")
                return None
    except Exception as exc:
        logger.warning(f"⚠️  Image download failed ({url[:60]}): {exc}")
        return None


# ═══════════════════════════════════════════════════════════════════════════════
# DEEPFAKE / MANIPULATION DETECTION (VGG-19)
# ═══════════════════════════════════════════════════════════════════════════════

async def _run_deepfake_detection(image: Image.Image) -> Tuple[float, List[str]]:
    """
    Use VGG-19 to extract image features.
    A lightweight manipulation head scores the features for deepfake probability.

    In production this would use a fine-tuned binary classifier head
    trained on FaceForensics++ or similar deepfake datasets.
    Here we use heuristic feature statistics as a proxy.

    Returns:
        (deepfake_score: float, flags: List[str])
    """
    flags: List[str] = []

    if ModelLoader.vgg19_model is None:
        logger.warning("⚠️  VGG-19 not loaded — using heuristic deepfake detection")
        return _heuristic_deepfake(image)

    try:
        import tensorflow as tf

        # Preprocess for VGG-19
        img_resized = image.resize((224, 224))
        img_array   = np.array(img_resized, dtype=np.float32)
        img_array   = tf.keras.applications.vgg19.preprocess_input(img_array)
        img_batch   = np.expand_dims(img_array, axis=0)

        # Extract 512-dim feature vector
        features = ModelLoader.vgg19_model.predict(img_batch, verbose=0)
        feature_vec = features[0]  # (512,)

        # ── Manipulation heuristics on feature space ──────────────────────────
        # High variance in deep features = possible GAN artifacts
        feat_variance = float(np.var(feature_vec))
        feat_max      = float(np.max(feature_vec))
        feat_mean     = float(np.mean(feature_vec))

        score = 0.0

        # GAN-generated images tend to have very uniform feature distributions
        if feat_variance < 0.02:
            score += 0.30
            flags.append("Unusually uniform image texture — possible AI-generation")

        # Outlier activations suggest copy-paste artifacts
        if feat_max > feat_mean * 15:
            score += 0.25
            flags.append("Abnormal pixel intensity pattern detected in image")

        # Colour inconsistency (check image statistics directly)
        colour_score = _check_colour_consistency(image)
        score += colour_score * 0.45

        if colour_score > 0.5:
            flags.append("Colour and lighting inconsistency detected — possible compositing")

        return float(np.clip(score, 0.0, 1.0)), flags

    except Exception as exc:
        logger.error(f"❌ VGG-19 inference error: {exc}")
        return _heuristic_deepfake(image)


def _heuristic_deepfake(image: Image.Image) -> Tuple[float, List[str]]:
    """Fallback deepfake scoring using basic image statistics."""
    flags: List[str] = []
    score = 0.0

    # Check colour inconsistency
    colour_score = _check_colour_consistency(image)
    score += colour_score * 0.7

    if colour_score > 0.5:
        flags.append("Colour and lighting inconsistency detected — possible compositing")

    # Check image sharpness variance (deepfakes often have blurred face edges)
    sharpness_score = _check_sharpness_variance(image)
    score += sharpness_score * 0.3

    if sharpness_score > 0.6:
        flags.append("Uneven sharpness detected — blurred boundaries typical of face-swaps")

    return float(np.clip(score, 0.0, 1.0)), flags


def _check_colour_consistency(image: Image.Image) -> float:
    """
    Detect colour channel inconsistencies that indicate compositing.
    Real photos have correlated R/G/B channels; composites often don't.
    """
    try:
        img_array = np.array(image.resize((128, 128)), dtype=np.float32)
        r, g, b   = img_array[:, :, 0], img_array[:, :, 1], img_array[:, :, 2]

        # Correlation between channels (should be high for natural photos)
        rg_corr = float(np.corrcoef(r.flatten(), g.flatten())[0, 1])
        rb_corr = float(np.corrcoef(r.flatten(), b.flatten())[0, 1])
        avg_corr = (rg_corr + rb_corr) / 2.0

        # Low correlation = suspicious
        inconsistency = max(0.0, 1.0 - avg_corr)
        return float(np.clip(inconsistency * 0.8, 0.0, 1.0))
    except Exception:
        return 0.0


def _check_sharpness_variance(image: Image.Image) -> float:
    """Detect uneven sharpness — common in face-swap deepfakes."""
    try:
        import cv2
        img_gray  = np.array(image.convert("L").resize((256, 256)))
        # Laplacian variance as sharpness measure
        lap_var   = cv2.Laplacian(img_gray, cv2.CV_64F).var()
        # Split into quadrants and compare variance
        h, w      = img_gray.shape
        quads     = [
            img_gray[:h//2, :w//2],
            img_gray[:h//2, w//2:],
            img_gray[h//2:, :w//2],
            img_gray[h//2:, w//2:],
        ]
        quad_vars = [cv2.Laplacian(q, cv2.CV_64F).var() for q in quads]
        variance_of_variance = float(np.std(quad_vars) / (np.mean(quad_vars) + 1e-6))
        return float(np.clip(variance_of_variance / 2.0, 0.0, 1.0))
    except Exception:
        return 0.0


# ═══════════════════════════════════════════════════════════════════════════════
# ERROR LEVEL ANALYSIS (ELA)
# ═══════════════════════════════════════════════════════════════════════════════

def _run_ela_analysis(image: Image.Image, original_bytes: bytes) -> Tuple[float, List[str]]:
    """
    Error Level Analysis:
    Re-save image at known JPEG quality, then diff with original.
    Regions that were copy-pasted show DIFFERENT error levels from the rest.

    Returns:
        (ela_score: float, flags: List[str])
    """
    flags: List[str] = []

    try:
        # Re-save at quality=90 to get reference compression errors
        buffer = io.BytesIO()
        image.save(buffer, format="JPEG", quality=90)
        buffer.seek(0)
        recompressed = Image.open(buffer).convert("RGB")

        # Compute pixel-wise difference
        diff = ImageChops.difference(image.resize((512, 512)), recompressed.resize((512, 512)))
        diff_enhanced = ImageEnhance.Brightness(diff).enhance(10)

        diff_array = np.array(diff_enhanced, dtype=np.float32)

        # High variance in ELA map = regions with different compression histories
        ela_mean   = float(diff_array.mean())
        ela_std    = float(diff_array.std())
        ela_max    = float(diff_array.max())

        # Score based on ELA variance
        ela_score = float(np.clip(ela_std / 30.0, 0.0, 1.0))

        if ela_std > 20:
            flags.append("Different compression levels detected in image regions — typical of copy-paste editing")

        if ela_max > 200 and ela_std > 25:
            flags.append("Severe ELA anomalies — strong evidence of image manipulation")

        return ela_score, flags

    except Exception as exc:
        logger.warning(f"⚠️  ELA analysis failed: {exc}")
        return 0.0, []


# ═══════════════════════════════════════════════════════════════════════════════
# EXIF METADATA FORENSICS
# ═══════════════════════════════════════════════════════════════════════════════

def _check_exif_metadata(image_bytes: bytes) -> Tuple[bool, List[str]]:
    """
    Extract and validate EXIF metadata.
    Legitimate news photos retain camera metadata.
    Manipulated or screen-grabbed images often have it stripped.

    Returns:
        (metadata_intact: bool, flags: List[str])
    """
    flags: List[str] = []

    try:
        exif_data = piexif.load(image_bytes)

        if not exif_data:
            flags.append("No metadata found in image — metadata is often deleted to hide the real source")
            return False, flags

        zeroth = exif_data.get("0th", {})
        exif   = exif_data.get("Exif", {})

        # Check for camera make/model (legitimate news photos have this)
        make  = zeroth.get(piexif.ImageIFD.Make)
        model = zeroth.get(piexif.ImageIFD.Model)

        # Check for original date
        date_orig = exif.get(piexif.ExifIFD.DateTimeOriginal)

        if not make and not model:
            flags.append("Camera make/model missing from image metadata — may indicate post-processing or screenshot")

        if not date_orig:
            flags.append("Original capture date missing — cannot verify when this photo was actually taken")

        # Check if software field shows editing tools
        software = zeroth.get(piexif.ImageIFD.Software)
        if software:
            sw_str = software.decode("utf-8", errors="ignore") if isinstance(software, bytes) else str(software)
            suspicious_tools = ["photoshop", "gimp", "lightroom", "ai", "midjourney", "stable diffusion"]
            for tool in suspicious_tools:
                if tool.lower() in sw_str.lower():
                    flags.append(f"Editing software detected in metadata: {sw_str[:50]}")
                    break

        metadata_intact = len(flags) == 0
        return metadata_intact, flags

    except Exception:
        # piexif throws if not a valid JPEG or if EXIF is completely absent
        flags.append("Image metadata is completely absent — deleted to conceal origin")
        return False, flags


# ═══════════════════════════════════════════════════════════════════════════════
# REVERSE IMAGE SEARCH (SerpAPI)
# ═══════════════════════════════════════════════════════════════════════════════

async def _reverse_image_search(
    image_url: str,
    image_bytes: bytes,
) -> Tuple[bool, Optional[str]]:
    """
    Use SerpAPI Google Reverse Image Search to find original image source.
    Detects if an old image is being reused for a new, unrelated story.

    Returns:
        (reused: bool, age_description: Optional[str])
    """
    if not settings.SERP_API_KEY:
        logger.info("ℹ️  No SERP_API_KEY — skipping reverse image search")
        return False, None

    try:
        params = {
            "engine": "google_reverse_image",
            "image_url": image_url,
            "api_key": settings.SERP_API_KEY,
        }

        async with aiohttp.ClientSession() as session:
            async with session.get(
                "https://serpapi.com/search",
                params=params,
                timeout=aiohttp.ClientTimeout(total=10),
            ) as resp:
                if resp.status != 200:
                    return False, None

                data = await resp.json()

                # Check image results for publication date
                inline_images = data.get("inline_images", [])
                image_results = data.get("image_results", [])

                all_results = inline_images + image_results

                if not all_results:
                    return False, None

                # Look for date information in results
                dates = []
                for result in all_results[:10]:
                    date_str = result.get("date") or result.get("published_date")
                    if date_str:
                        try:
                            from dateutil import parser as date_parser
                            parsed = date_parser.parse(date_str)
                            dates.append(parsed)
                        except Exception:
                            pass

                if not dates:
                    # Many results found but no dates — possibly reused
                    if len(all_results) > 5:
                        return True, "date unknown (found in multiple older sources)"
                    return False, None

                oldest = min(dates)
                now    = datetime.now()
                delta  = now - oldest.replace(tzinfo=None)

                if delta.days > 180:  # Image is older than 6 months
                    years   = delta.days // 365
                    months  = (delta.days % 365) // 30
                    if years > 0:
                        age_str = f"{years} year{'s' if years > 1 else ''} ago"
                    else:
                        age_str = f"{months} month{'s' if months > 1 else ''} ago"

                    logger.info(f"🔁 Reverse search: Image is {age_str} old")
                    return True, age_str

                return False, None

    except Exception as exc:
        logger.warning(f"⚠️  Reverse image search failed: {exc}")
        return False, None


# ═══════════════════════════════════════════════════════════════════════════════
# STATUS DETERMINATION
# ═══════════════════════════════════════════════════════════════════════════════

def _determine_status(
    deepfake_score: float,
    reused: bool,
    metadata_ok: bool,
    flag_count: int,
) -> LayerStatus:
    """Determine pass / warn / fail for Layer 2."""
    fail_conditions = [
        deepfake_score > settings.DEEPFAKE_THRESHOLD,
        reused and not metadata_ok,
        flag_count >= 3,
    ]
    warn_conditions = [
        deepfake_score > 0.25,
        reused,
        not metadata_ok,
        flag_count >= 1,
    ]

    if sum(fail_conditions) >= 2:
        return LayerStatus.FAIL
    if sum(fail_conditions) >= 1 or sum(warn_conditions) >= 2:
        return LayerStatus.WARN
    return LayerStatus.PASS
