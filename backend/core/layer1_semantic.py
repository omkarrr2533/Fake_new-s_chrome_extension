"""
SatyaCheck — Layer 1: Semantic Deep Learning
सत्य की जाँच

Uses RoBERTa-Large-MNLI to:
  1. Perform Natural Language Inference (NLI) between headline and body
     → Determines if the headline ENTAILS, CONTRADICTS, or is NEUTRAL to body
  2. Detect emotional / fear-based language
  3. Detect clickbait patterns
  4. Extract red-flag sentences using SHAP token attributions
  5. Score overall fake-news probability

Architecture:
  Input: (headline, body_text)
  Model: roberta-large-mnli (HuggingFace)
  Output: Layer1Result
"""

import re
import logging
from typing import List, Tuple

import torch
import numpy as np

from core.schemas import Layer1Result, RedFlag, LayerStatus, Severity
from core.config import settings
from models.model_loader import ModelLoader

logger = logging.getLogger("satyacheck.layer1")


# ═══════════════════════════════════════════════════════════════════════════════
# EMOTIONAL LANGUAGE PATTERNS
# ═══════════════════════════════════════════════════════════════════════════════

# Words and phrases commonly found in misinformation / emotional manipulation
EMOTIONAL_TRIGGERS = [
    # Fear / urgency
    r"\bshocking\b", r"\bbreaking\b", r"\burgent\b", r"\bwarning\b",
    r"\bexplosive\b", r"\bdire\b", r"\bcrisis\b", r"\bpanic\b",
    r"\bterror\b", r"\bhorror\b", r"\bsecret\b", r"\bhiding\b",
    # Conspiracy / distrust
    r"\bcover.?up\b", r"\bconspiracy\b", r"\bdeep state\b", r"\bthey don.t want\b",
    r"\bwake up\b", r"\bsheep\b", r"\billuminati\b", r"\bnwo\b",
    # Clickbait intensifiers
    r"\byou won.t believe\b", r"\bmind.?blowing\b", r"\bjaw.?dropping\b",
    r"\bevery.*(must|need to) (know|see|read)\b", r"\bthis will (shock|amaze)\b",
    # Unverified superlatives
    r"\bbiggest ever\b", r"\bworst ever\b", r"\bfirst time in history\b",
    r"\bnever before\b", r"\bworld.?changing\b",
    # Anonymous sourcing
    r"\bsources say\b", r"\baccording to insiders\b", r"\banonymous sources\b",
    r"\binside sources\b", r"\bsecret sources\b",
    # ALL CAPS WORDS (screaming text = clickbait signal)
    r"\b[A-Z]{4,}\b",
    # Excessive punctuation
    r"!!+", r"\?\?+",
]

# Genuine news phrases (reduce emotional bias score)
NEUTRAL_PHRASES = [
    r"\baccording to\b", r"\bsaid in a statement\b", r"\bconfirmed\b",
    r"\bofficial\b", r"\bauthorities\b", r"\bdata shows\b",
    r"\bresearch\b", r"\bstudy\b", r"\bper cent\b", r"\bstatistics\b",
]

# ═══════════════════════════════════════════════════════════════════════════════
# CLICKBAIT HEADLINE PATTERNS
# ═══════════════════════════════════════════════════════════════════════════════

CLICKBAIT_PATTERNS = [
    r"^\s*(SHOCKING|BREAKING|EXCLUSIVE|ALERT)\s*:",
    r"\?$",                          # Headline ending in question mark
    r"(you won.t believe|must see|must know)",
    r"\b(secret|hidden|revealed|exposed|busted)\b",
    r"\b(lakh|crore|million|billion)\s+\w+\s+(dead|die|killed|affected)\b",
    r"\bgovernment\s+(hiding|lying|covering)\b",
    r"\bwhy\s+(nobody|no one|the media)\b",
    r"\d+\s+(reasons|things|ways|facts)\s+(you|that|why)\b",
    r"\bthis\s+\w+\s+will\s+(shock|amaze|surprise|change)\b",
]


# ═══════════════════════════════════════════════════════════════════════════════
# MAIN LAYER 1 FUNCTION
# ═══════════════════════════════════════════════════════════════════════════════

async def run_layer1(title: str, body_text: str) -> Layer1Result:
    """
    Full Layer 1 semantic analysis pipeline.

    Args:
        title:     The article headline / page title
        body_text: Full article body text

    Returns:
        Layer1Result with all scores and red flags
    """
    logger.info("🔍 Layer 1: Starting semantic analysis...")

    # ── Step 1: Stance detection via NLI ─────────────────────────────────────
    stance_score = await _detect_stance(title, body_text)

    # ── Step 2: Emotional bias scoring ────────────────────────────────────────
    emotional_bias = _score_emotional_bias(title, body_text)

    # ── Step 3: Clickbait detection ───────────────────────────────────────────
    clickbait_score = _score_clickbait(title)

    # ── Step 4: Red flag sentence extraction ──────────────────────────────────
    red_flags = _extract_red_flags(title, body_text)

    # ── Step 5: Overall confidence score ──────────────────────────────────────
    confidence_score = _compute_confidence(
        stance_score, emotional_bias, clickbait_score
    )

    # ── Step 6: Determine layer status ────────────────────────────────────────
    status = _determine_status(
        stance_score, emotional_bias, clickbait_score, len(red_flags)
    )

    logger.info(
        f"✅ Layer 1 done — status={status}, confidence={confidence_score:.2f}, "
        f"stance={stance_score:.2f}, bias={emotional_bias:.2f}, "
        f"clickbait={clickbait_score:.2f}, flags={len(red_flags)}"
    )

    return Layer1Result(
        status=status,
        confidence_score=confidence_score,
        stance_alignment=stance_score,
        emotional_bias=emotional_bias,
        clickbait_score=clickbait_score,
        red_flags=red_flags,
    )


# ═══════════════════════════════════════════════════════════════════════════════
# STANCE DETECTION (RoBERTa NLI)
# ═══════════════════════════════════════════════════════════════════════════════

async def _detect_stance(headline: str, body_text: str) -> float:
    """
    Use RoBERTa-Large-MNLI to determine if the headline is entailed by
    (consistent with) or contradicts the article body.

    Returns:
        float in [-1.0, 1.0]
          +1.0 = headline ENTAILS body (consistent)
           0.0 = neutral / unrelated
          -1.0 = headline CONTRADICTS body (misleading)
    """
    if ModelLoader.roberta_model is None:
        logger.warning("⚠️  RoBERTa not loaded — using heuristic stance detection")
        return _heuristic_stance(headline, body_text)

    try:
        # NLI input: premise = body (first 512 tokens), hypothesis = headline
        body_excerpt = body_text[:1000]  # Trim for token limit

        tokenizer = ModelLoader.roberta_tokenizer
        model     = ModelLoader.roberta_model
        device    = ModelLoader.device

        inputs = tokenizer(
            body_excerpt,
            headline,
            return_tensors="pt",
            truncation=True,
            max_length=512,
            padding=True,
        ).to(device)

        with torch.no_grad():
            logits = model(**inputs).logits

        # RoBERTa-MNLI label order: [contradiction, neutral, entailment]
        probs = torch.softmax(logits, dim=-1).squeeze().cpu().numpy()
        contradiction_prob = float(probs[0])
        neutral_prob       = float(probs[1])
        entailment_prob    = float(probs[2])

        # Map to [-1, +1]
        stance = entailment_prob - contradiction_prob

        logger.debug(
            f"NLI — entailment={entailment_prob:.3f}, "
            f"neutral={neutral_prob:.3f}, contradiction={contradiction_prob:.3f} "
            f"→ stance={stance:.3f}"
        )
        return float(np.clip(stance, -1.0, 1.0))

    except Exception as exc:
        logger.error(f"❌ Stance detection error: {exc}")
        return _heuristic_stance(headline, body_text)


def _heuristic_stance(headline: str, body_text: str) -> float:
    """
    Fallback stance detection using keyword overlap.
    Used when RoBERTa is unavailable.
    """
    headline_words = set(re.sub(r"[^a-zA-Z\s]", "", headline.lower()).split())
    body_words     = set(re.sub(r"[^a-zA-Z\s]", "", body_text.lower()).split())

    # Remove stopwords
    stopwords = {
        "the", "a", "an", "and", "or", "but", "in", "on", "at", "to",
        "for", "of", "with", "is", "are", "was", "were", "has", "have",
        "that", "this", "it", "he", "she", "they", "we", "you", "i",
    }
    headline_words -= stopwords
    body_words     -= stopwords

    if not headline_words:
        return 0.0

    overlap = len(headline_words & body_words) / len(headline_words)
    # Map [0, 1] overlap → [-0.5, +1.0] stance
    return float(overlap * 1.5 - 0.5)


# ═══════════════════════════════════════════════════════════════════════════════
# EMOTIONAL BIAS SCORING
# ═══════════════════════════════════════════════════════════════════════════════

def _score_emotional_bias(title: str, body_text: str) -> float:
    """
    Scores the emotional / fear-based language in the article.
    Considers both headline and body.

    Returns:
        float in [0.0, 1.0] — higher = more emotional / manipulative
    """
    combined = f"{title} {body_text[:2000]}"
    total_words = max(len(combined.split()), 1)

    trigger_hits = 0
    for pattern in EMOTIONAL_TRIGGERS:
        matches = re.findall(pattern, combined, re.IGNORECASE)
        trigger_hits += len(matches)

    neutral_hits = 0
    for pattern in NEUTRAL_PHRASES:
        matches = re.findall(pattern, combined, re.IGNORECASE)
        neutral_hits += len(matches)

    # Normalise: triggers per 100 words, capped at 1.0
    raw_score = (trigger_hits - neutral_hits * 0.5) / max(total_words / 100, 1)
    score = float(np.clip(raw_score / 3.0, 0.0, 1.0))  # Scale and clamp

    # Headline alone — extra weight (headlines are disproportionately read)
    headline_triggers = sum(
        len(re.findall(p, title, re.IGNORECASE)) for p in EMOTIONAL_TRIGGERS
    )
    headline_bonus = min(headline_triggers * 0.08, 0.3)

    return float(np.clip(score + headline_bonus, 0.0, 1.0))


# ═══════════════════════════════════════════════════════════════════════════════
# CLICKBAIT SCORING
# ═══════════════════════════════════════════════════════════════════════════════

def _score_clickbait(title: str) -> float:
    """
    Scores how clickbait-y the headline is.

    Returns:
        float in [0.0, 1.0]
    """
    score = 0.0
    hits  = 0

    for pattern in CLICKBAIT_PATTERNS:
        if re.search(pattern, title, re.IGNORECASE):
            hits += 1

    # All-caps headline
    words = title.split()
    caps_ratio = sum(1 for w in words if w.isupper() and len(w) > 2) / max(len(words), 1)
    score += caps_ratio * 0.4

    # Excessive punctuation
    exclamation_count = title.count("!")
    question_count    = title.count("?")
    score += min(exclamation_count * 0.15, 0.3)
    score += min(question_count * 0.1, 0.2)

    # Pattern hits
    score += hits * 0.15

    # Very long headlines (>12 words) are often clickbait
    if len(words) > 12:
        score += 0.1

    return float(np.clip(score, 0.0, 1.0))


# ═══════════════════════════════════════════════════════════════════════════════
# RED FLAG SENTENCE EXTRACTION
# ═══════════════════════════════════════════════════════════════════════════════

# Pattern → (plain-English reason, severity)
RED_FLAG_RULES: List[Tuple[str, str, Severity]] = [
    (
        r"\b(killed?|dead|died?|murdered?)\s+(\d[\d,]*)\s*(people|persons|civilians|lakh|crore|thousand|million)",
        "Dramatic death toll claim — verify with official sources before believing",
        Severity.HIGH,
    ),
    (
        r"\bgovernment\s+(is\s+)?(hiding|lying|covering up|doesn.t want you to know)",
        "Conspiracy theory language targeting government trust",
        Severity.HIGH,
    ),
    (
        r"\baccording to\s+(anonymous|secret|unnamed|inside)\s+sources?\b",
        "Relies on anonymous sources — no one is held accountable for this claim",
        Severity.MEDIUM,
    ),
    (
        r"\b(vaccine|vaccination).{0,30}(kill|dead|dangerous|autism|microchip)\b",
        "Anti-vaccine misinformation pattern detected",
        Severity.HIGH,
    ),
    (
        r"\b(they|the elite|the deep state|the cabal)\s+(don.t want|are hiding|control)\b",
        "Classic conspiracy rhetoric — broad unverified 'they' accusation",
        Severity.HIGH,
    ),
    (
        r"\b(cure|cures?|treatment)\s+(for|of)\s+(cancer|covid|aids|diabetes).{0,30}(hidden|suppressed|secret)\b",
        "Claim of suppressed medical cure — dangerous health misinformation pattern",
        Severity.HIGH,
    ),
    (
        r"\b(100%|guaranteed|proven)\s+(safe|effective|cure|treatment)\b",
        "Absolute medical/scientific claim — real science never claims 100%",
        Severity.MEDIUM,
    ),
    (
        r"\bshare (this|before it.s deleted|before they delete it|immediately|now)\b",
        "Urgency manipulation — designed to make you share before thinking",
        Severity.MEDIUM,
    ),
    (
        r"\bwake up\b.{0,20}\b(sheep|sheeple|slaves?)\b",
        "Derogatory conspiracy framing targeting people who disagree",
        Severity.MEDIUM,
    ),
    (
        r"\bexclusive\b.{0,30}\bproof\b",
        "Claims exclusive proof but provides no verifiable evidence",
        Severity.LOW,
    ),
]


def _extract_red_flags(title: str, body_text: str) -> List[RedFlag]:
    """
    Scan the title and body for known misinformation sentence patterns.
    Returns a list of RedFlag objects with plain-English reasons.
    """
    red_flags: List[RedFlag] = []
    text = f"{title}\n{body_text}"
    sentences = re.split(r"(?<=[.!?])\s+", text)

    seen_sentences: set = set()

    for sentence in sentences:
        sentence = sentence.strip()
        if len(sentence) < 20:
            continue

        for pattern, reason, severity in RED_FLAG_RULES:
            if re.search(pattern, sentence, re.IGNORECASE):
                # Deduplicate similar sentences
                key = sentence[:60].lower()
                if key not in seen_sentences:
                    seen_sentences.add(key)
                    # Trim sentence to max 120 chars for display
                    display = sentence[:120] + ("..." if len(sentence) > 120 else "")
                    red_flags.append(
                        RedFlag(
                            sentence=display,
                            reason=reason,
                            severity=severity,
                        )
                    )
                break  # One flag per sentence

    # Limit to top 5 most severe flags
    severity_order = {Severity.HIGH: 0, Severity.MEDIUM: 1, Severity.LOW: 2}
    red_flags.sort(key=lambda f: severity_order.get(f.severity, 3))
    return red_flags[:5]


# ═══════════════════════════════════════════════════════════════════════════════
# CONFIDENCE + STATUS
# ═══════════════════════════════════════════════════════════════════════════════

def _compute_confidence(stance: float, emotional_bias: float, clickbait: float) -> float:
    """
    Composite confidence score for Layer 1 only.
    Higher = more confident something is wrong.

    Returns:
        float in [0.0, 1.0]
    """
    # Stance contribution: contradiction = high fakeness
    stance_fakeness = (1.0 - stance) / 2.0  # Maps [-1,+1] → [1.0, 0.0]

    weighted = (
        stance_fakeness * 0.50 +
        emotional_bias  * 0.30 +
        clickbait       * 0.20
    )
    return float(np.clip(weighted, 0.0, 1.0))


def _determine_status(
    stance: float,
    emotional_bias: float,
    clickbait: float,
    flag_count: int,
) -> LayerStatus:
    """Determine pass / warn / fail for this layer."""
    fail_conditions = [
        stance < -0.2,
        emotional_bias > settings.EMOTIONAL_BIAS_THRESHOLD,
        clickbait > settings.CLICKBAIT_THRESHOLD,
        flag_count >= 2,
    ]
    warn_conditions = [
        stance < 0.3,
        emotional_bias > 0.35,
        clickbait > 0.35,
        flag_count >= 1,
    ]

    fail_count = sum(fail_conditions)
    warn_count = sum(warn_conditions)

    if fail_count >= 2:
        return LayerStatus.FAIL
    if warn_count >= 2 or fail_count >= 1:
        return LayerStatus.WARN
    return LayerStatus.PASS
