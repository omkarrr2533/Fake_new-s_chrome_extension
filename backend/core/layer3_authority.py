"""
SatyaCheck — Layer 3: Authority & Metadata Intelligence
सत्य की जाँच

Verifies the credibility of the news source using:
  1. WHOIS domain forensics — domain age, registrar, country
  2. SSL certificate validation — is the site secure?
  3. Imposter domain detection — does this site mimic a known trusted brand?
  4. Source credibility index — pre-built database of known Indian news outlets
  5. Google Fact Check Explorer API — real-time fact-check results for the claim

Architecture:
  Input: (domain, title, body_text)
  APIs: WHOIS, SSL, Google Fact Check Explorer
  Output: Layer3Result
"""

import logging
import asyncio
import ssl
import socket
from typing import List, Optional, Tuple
from datetime import datetime, timezone

import aiohttp
import whois
import tldextract

from core.schemas import Layer3Result, FactCheckResult, LayerStatus
from core.config import settings

logger = logging.getLogger("satyacheck.layer3")


# ═══════════════════════════════════════════════════════════════════════════════
# SOURCE CREDIBILITY INDEX
# Pre-built credibility scores for major Indian and international news outlets.
# Scores are based on: editorial standards, fact-checking history, IFCN membership
# ═══════════════════════════════════════════════════════════════════════════════

CREDIBILITY_INDEX: dict = {
    # ── Tier 1 — Highly Trusted (85–100) ──────────────────────────────────────
    "thehindu.com":        97,
    "ndtv.com":            94,
    "indianexpress.com":   93,
    "hindustantimes.com":  91,
    "bbc.com":             97,
    "bbc.co.uk":           97,
    "reuters.com":         98,
    "apnews.com":          98,
    "pti.in":              92,
    "ani.in":              88,
    "theprint.in":         85,
    "thewire.in":          83,
    "scroll.in":           82,
    "livemint.com":        90,
    "businessstandard.com": 89,
    "economictimes.com":   88,
    "timesofindia.com":    85,
    "telegraphindia.com":  84,

    # ── Tier 2 — Generally Trusted (60–84) ───────────────────────────────────
    "indiatoday.in":       79,
    "news18.com":          75,
    "zeenews.india.com":   72,
    "aajtak.in":           71,
    "abplive.com":         70,
    "firstpost.com":       74,
    "theweek.in":          73,
    "outlookindia.com":    76,
    "deccanherald.com":    80,
    "newindianexpress.com": 77,
    "tribuneindia.com":    78,

    # ── Fact-Check Outlets (95+) ──────────────────────────────────────────────
    "boomlive.in":         97,
    "altnews.in":          96,
    "factchecker.in":      95,
    "indiacheck.org":      94,
    "vishvasnews.com":     90,
    "factcrescendo.com":   91,

    # ── Known Unreliable / Satire Sites (0–25) ─────────────────────────────────
    "postcard.news":        8,
    "rightlog.in":         10,
    "thenewshimachal.com": 12,
    "newsmobile.in":       40,  # mixed record
}

# Known trusted Indian news brand names (for imposter detection)
TRUSTED_BRAND_NAMES = {
    "ndtv", "thehindu", "indianexpress", "hindustantimes",
    "timesofindia", "aajtak", "zeenews", "abplive", "news18",
    "indiatoday", "livemint", "economictimes", "businessstandard",
    "bbc", "reuters", "samachar", "dainikbhaskar", "jagran",
    "amarujala", "navbharattimes", "livehindustan",
}


# ═══════════════════════════════════════════════════════════════════════════════
# MAIN LAYER 3 FUNCTION
# ═══════════════════════════════════════════════════════════════════════════════

async def run_layer3(domain: str, title: str, body_text: str) -> Layer3Result:
    """
    Full Layer 3 authority and metadata intelligence pipeline.

    Args:
        domain:    Root domain of the article (e.g., 'thehindu.com')
        title:     Article headline (used for fact-check query)
        body_text: Article body (first paragraph used for fact-check)

    Returns:
        Layer3Result
    """
    logger.info(f"🌐 Layer 3: Starting authority check for domain '{domain}'...")

    # Run WHOIS, SSL, and fact-check concurrently for speed
    whois_task    = asyncio.create_task(_get_domain_info(domain))
    ssl_task      = asyncio.create_task(_check_ssl(domain))
    factchk_task  = asyncio.create_task(_fetch_fact_checks(title))

    domain_info            = await whois_task
    ssl_valid              = await ssl_task
    fact_check_results     = await factchk_task

    domain_age_months: int = domain_info.get("age_months", 0)
    domain_age_str: str    = domain_info.get("age_str", "Unknown")
    registrar: str         = domain_info.get("registrar", "Unknown")
    country: str           = domain_info.get("country", "Unknown")

    # Credibility score
    credibility: int       = _get_credibility_score(domain)

    # Imposter detection
    is_imposter, mimicked  = _detect_imposter(domain)

    # Determine status
    status = _determine_status(
        domain_age_months,
        ssl_valid,
        credibility,
        is_imposter,
        fact_check_results,
    )

    logger.info(
        f"✅ Layer 3 done — status={status}, domain_age={domain_age_str}, "
        f"ssl={ssl_valid}, credibility={credibility}, imposter={is_imposter}, "
        f"fact_checks={len(fact_check_results)}"
    )

    return Layer3Result(
        status=status,
        domain_age=domain_age_str,
        domain_age_months=domain_age_months,
        ssl_valid=ssl_valid,
        fact_check_results=fact_check_results,
        credibility_score=credibility,
        is_imposter=is_imposter,
        mimicked_domain=mimicked,
        registrar=registrar,
        country=country,
    )


# ═══════════════════════════════════════════════════════════════════════════════
# WHOIS DOMAIN FORENSICS
# ═══════════════════════════════════════════════════════════════════════════════

async def _get_domain_info(domain: str) -> dict:
    """
    Perform async WHOIS lookup to determine domain age, registrar, and country.
    WHOIS is blocking — run in executor to avoid blocking the event loop.
    """
    loop = asyncio.get_event_loop()
    try:
        result = await asyncio.wait_for(
            loop.run_in_executor(None, _whois_lookup, domain),
            timeout=settings.WHOIS_TIMEOUT_SECONDS,
        )
        return result
    except asyncio.TimeoutError:
        logger.warning(f"⚠️  WHOIS timeout for {domain}")
        return {"age_months": 0, "age_str": "Unknown", "registrar": "Unknown", "country": "Unknown"}
    except Exception as exc:
        logger.warning(f"⚠️  WHOIS error for {domain}: {exc}")
        return {"age_months": 0, "age_str": "Unknown", "registrar": "Unknown", "country": "Unknown"}


def _whois_lookup(domain: str) -> dict:
    """Synchronous WHOIS lookup (run in executor)."""
    try:
        w = whois.whois(domain)

        creation_date = w.creation_date
        if isinstance(creation_date, list):
            creation_date = creation_date[0]

        if not creation_date:
            return {
                "age_months": 0, "age_str": "Unknown",
                "registrar": str(w.registrar or "Unknown"),
                "country": str(w.country or "Unknown"),
            }

        # Normalise timezone
        if creation_date.tzinfo is not None:
            creation_date = creation_date.replace(tzinfo=None)

        now   = datetime.now()
        delta = now - creation_date
        months = delta.days // 30
        years  = delta.days // 365

        if years >= 2:
            age_str = f"{years} years"
        elif months >= 1:
            age_str = f"{months} months"
        else:
            age_str = f"{delta.days} days"

        return {
            "age_months": months,
            "age_str": age_str,
            "registrar": str(w.registrar or "Unknown")[:60],
            "country": str(w.country or "Unknown")[:30],
        }

    except Exception as exc:
        raise exc


# ═══════════════════════════════════════════════════════════════════════════════
# SSL CERTIFICATE CHECK
# ═══════════════════════════════════════════════════════════════════════════════

async def _check_ssl(domain: str) -> bool:
    """
    Verify that the domain has a valid SSL certificate.
    No HTTPS = major red flag for a 'news' website.
    """
    loop = asyncio.get_event_loop()
    try:
        result = await asyncio.wait_for(
            loop.run_in_executor(None, _ssl_check_sync, domain),
            timeout=5,
        )
        return result
    except Exception:
        return False


def _ssl_check_sync(domain: str) -> bool:
    """Synchronous SSL check."""
    try:
        ctx = ssl.create_default_context()
        with socket.create_connection((domain, 443), timeout=4) as sock:
            with ctx.wrap_socket(sock, server_hostname=domain) as ssock:
                cert = ssock.getpeercert()
                # Check cert is not expired
                not_after = cert.get("notAfter")
                if not_after:
                    expiry = datetime.strptime(not_after, "%b %d %H:%M:%S %Y %Z")
                    if expiry < datetime.now():
                        return False
                return True
    except Exception:
        return False


# ═══════════════════════════════════════════════════════════════════════════════
# GOOGLE FACT CHECK EXPLORER API
# ═══════════════════════════════════════════════════════════════════════════════

async def _fetch_fact_checks(query: str) -> List[FactCheckResult]:
    """
    Query the Google Fact Check Tools API for existing fact-checks
    related to the article's main claim.

    Returns up to 5 relevant fact-check results.
    """
    if not settings.GOOGLE_FACTCHECK_API_KEY:
        logger.info("ℹ️  No Google Fact Check API key — skipping")
        return []

    try:
        # Use first 100 chars of title as search query
        search_query = query[:100].strip()

        params = {
            "key": settings.GOOGLE_FACTCHECK_API_KEY,
            "query": search_query,
            "languageCode": "en",
            "pageSize": 5,
        }

        async with aiohttp.ClientSession() as session:
            async with session.get(
                settings.GOOGLE_FACTCHECK_API_URL,
                params=params,
                timeout=aiohttp.ClientTimeout(total=8),
            ) as resp:
                if resp.status != 200:
                    logger.warning(f"⚠️  Google Fact Check API returned {resp.status}")
                    return []

                data = await resp.json()

        results: List[FactCheckResult] = []
        for item in data.get("claims", []):
            text        = item.get("text", "")
            claimant    = item.get("claimant", "")
            claim_review = item.get("claimReview", [{}])[0]

            rating    = claim_review.get("textualRating", "UNVERIFIED")
            publisher = claim_review.get("publisher", {}).get("name", "Unknown")
            url       = claim_review.get("url", "")

            results.append(FactCheckResult(
                claim=text[:200],
                rating=rating.upper(),
                publisher=publisher,
                url=url,
            ))

        logger.info(f"✅ Google Fact Check: found {len(results)} result(s)")
        return results

    except Exception as exc:
        logger.warning(f"⚠️  Google Fact Check API error: {exc}")
        return []


# ═══════════════════════════════════════════════════════════════════════════════
# SOURCE CREDIBILITY SCORING
# ═══════════════════════════════════════════════════════════════════════════════

def _get_credibility_score(domain: str) -> int:
    """
    Look up the domain in our credibility index.
    Unknown domains get a default score based on domain age heuristics.
    """
    # Exact match
    if domain in CREDIBILITY_INDEX:
        return CREDIBILITY_INDEX[domain]

    # Strip 'www.'
    clean = domain.lstrip("www.")
    if clean in CREDIBILITY_INDEX:
        return CREDIBILITY_INDEX[clean]

    # Partial match (e.g., 'mobile.ndtv.com' → 'ndtv.com')
    for known_domain, score in CREDIBILITY_INDEX.items():
        if known_domain in domain:
            return score

    # Unknown domain — return neutral-low score
    logger.info(f"ℹ️  Domain '{domain}' not in credibility index — defaulting to 35")
    return 35


# ═══════════════════════════════════════════════════════════════════════════════
# IMPOSTER DOMAIN DETECTION
# ═══════════════════════════════════════════════════════════════════════════════

def _detect_imposter(domain: str) -> Tuple[bool, Optional[str]]:
    """
    Detect domains that mimic trusted Indian news brands.

    Examples of imposter patterns:
      ndtv-news.com       (legitimate: ndtv.com)
      the-hindu-news.net  (legitimate: thehindu.com)
      ndtvlive.xyz        (legitimate: ndtv.com)

    Returns:
        (is_imposter: bool, mimicked_domain: Optional[str])
    """
    extracted = tldextract.extract(domain)
    domain_name = extracted.domain.lower()
    suffix      = extracted.suffix.lower()

    # Trusted TLDs — Indian news sites use these
    trusted_tlds = {"com", "in", "co.in", "net", "org", "co"}

    for brand in TRUSTED_BRAND_NAMES:
        # Contains brand name but is NOT the real domain
        if brand in domain_name and domain_name != brand:
            # Verify it's not just a subdomain of the real site
            real_domain = f"{brand}.com"
            if domain != real_domain and domain != f"www.{real_domain}":
                logger.info(f"🚨 Imposter detected: '{domain}' mimics '{real_domain}'")
                return True, real_domain

        # Domain name is very similar (typosquatting): e.g., 'ndtw.com', 'ndtv1.com'
        if _levenshtein_distance(domain_name, brand) <= 2 and domain_name != brand:
            real_domain = f"{brand}.com"
            logger.info(f"🚨 Typosquatting detected: '{domain}' mimics '{real_domain}'")
            return True, real_domain

    return False, None


def _levenshtein_distance(s1: str, s2: str) -> int:
    """Compute edit distance between two strings."""
    if len(s1) < len(s2):
        return _levenshtein_distance(s2, s1)
    if len(s2) == 0:
        return len(s1)

    prev_row = range(len(s2) + 1)
    for i, c1 in enumerate(s1):
        curr_row = [i + 1]
        for j, c2 in enumerate(s2):
            ins  = prev_row[j + 1] + 1
            delt = curr_row[j] + 1
            sub  = prev_row[j] + (c1 != c2)
            curr_row.append(min(ins, delt, sub))
        prev_row = curr_row

    return prev_row[-1]


# ═══════════════════════════════════════════════════════════════════════════════
# STATUS DETERMINATION
# ═══════════════════════════════════════════════════════════════════════════════

def _determine_status(
    domain_age_months: int,
    ssl_valid: bool,
    credibility: int,
    is_imposter: bool,
    fact_checks: List[FactCheckResult],
) -> LayerStatus:
    """Determine pass / warn / fail for Layer 3."""

    # Instant fail conditions
    if is_imposter:
        return LayerStatus.FAIL

    has_false_factcheck = any(
        "FALSE" in fc.rating.upper() or "INCORRECT" in fc.rating.upper()
        for fc in fact_checks
    )
    if has_false_factcheck and domain_age_months < 6:
        return LayerStatus.FAIL

    fail_conditions = [
        domain_age_months < 3,
        not ssl_valid,
        credibility < 20,
        has_false_factcheck,
    ]
    warn_conditions = [
        domain_age_months < 12,
        credibility < 50,
        any("UNVERIFIED" in fc.rating.upper() or "MISLEADING" in fc.rating.upper() for fc in fact_checks),
    ]

    if sum(fail_conditions) >= 2:
        return LayerStatus.FAIL
    if sum(fail_conditions) >= 1 or sum(warn_conditions) >= 2:
        return LayerStatus.WARN
    return LayerStatus.PASS
