"""
SatyaCheck — /api/v1/factcheck Route
सत्य की जाँच

GET /api/v1/factcheck?claim=...
  → Standalone fact-check endpoint
  → Queries Google Fact Check Explorer API for a specific claim
  → Can be used independently of the full pipeline

Useful for:
  - Quick claim verification
  - Building a standalone fact-check widget
  - Batch processing known claims
"""

import logging
from fastapi import APIRouter, HTTPException, Query, status
from fastapi.responses import ORJSONResponse
from typing import List

from core.schemas import FactCheckResult, FactCheckRequest
from core.layer3_authority import _fetch_fact_checks

logger = logging.getLogger("satyacheck.routes.factcheck")

router = APIRouter()


# ═══════════════════════════════════════════════════════════════════════════════
# GET /api/v1/factcheck
# ═══════════════════════════════════════════════════════════════════════════════

@router.get(
    "/factcheck",
    response_class=ORJSONResponse,
    status_code=status.HTTP_200_OK,
    summary="Fact-check a specific claim",
    description=(
        "Query the Google Fact Check Explorer API for existing fact-check results "
        "related to a specific claim or article headline. "
        "Returns up to 5 matching fact-check reports."
    ),
)
async def fact_check_claim(
    claim: str = Query(
        ...,
        min_length=10,
        max_length=500,
        description="The claim or headline to fact-check",
        example="Vaccine killed 20 lakh people in India",
    ),
    language: str = Query(
        default="en",
        description="Language code for the search (en, hi, etc.)",
    ),
) -> dict:
    """
    Standalone fact-check endpoint.
    Queries Google Fact Check Tools API and returns structured results.
    """
    logger.info(f"📋 Fact-check request: '{claim[:60]}...'")

    try:
        results = await _fetch_fact_checks(claim)

        if not results:
            return {
                "claim": claim,
                "results_found": 0,
                "results": [],
                "message": "No fact-check reports found for this claim.",
            }

        return {
            "claim": claim,
            "results_found": len(results),
            "results": [r.model_dump() for r in results],
        }

    except Exception as exc:
        logger.error(f"❌ Fact-check error: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Fact-check failed: {str(exc)}",
        )


# ═══════════════════════════════════════════════════════════════════════════════
# POST /api/v1/factcheck
# ═══════════════════════════════════════════════════════════════════════════════

@router.post(
    "/factcheck",
    response_class=ORJSONResponse,
    status_code=status.HTTP_200_OK,
    summary="Fact-check a claim (POST)",
    description="POST version of the fact-check endpoint — useful for longer claims.",
)
async def fact_check_claim_post(payload: FactCheckRequest) -> dict:
    """POST version for longer claims that don't fit in a URL query parameter."""
    logger.info(f"📋 Fact-check POST: '{payload.claim[:60]}...'")

    try:
        results = await _fetch_fact_checks(payload.claim)
        return {
            "claim": payload.claim,
            "results_found": len(results),
            "results": [r.model_dump() for r in results],
        }
    except Exception as exc:
        logger.error(f"❌ Fact-check POST error: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        )


# ═══════════════════════════════════════════════════════════════════════════════
# GET /api/v1/factcheck/sources
# ═══════════════════════════════════════════════════════════════════════════════

@router.get(
    "/factcheck/sources",
    response_class=ORJSONResponse,
    status_code=status.HTTP_200_OK,
    summary="List trusted fact-check sources",
    description="Returns the list of trusted Indian and international fact-checking organisations.",
)
async def list_factcheck_sources() -> dict:
    """
    Returns our curated list of trusted fact-checking organisations.
    These are the sources whose ratings carry the most weight in Layer 3.
    """
    return {
        "sources": [
            {
                "name": "BOOM Live",
                "url": "https://www.boomlive.in",
                "country": "India",
                "ifcn_member": True,
                "languages": ["English", "Hindi", "Bengali"],
            },
            {
                "name": "Alt News",
                "url": "https://www.altnews.in",
                "country": "India",
                "ifcn_member": True,
                "languages": ["English", "Hindi"],
            },
            {
                "name": "FactCheck India",
                "url": "https://www.factcheckindia.com",
                "country": "India",
                "ifcn_member": True,
                "languages": ["English"],
            },
            {
                "name": "Vishvas News",
                "url": "https://www.vishvasnews.com",
                "country": "India",
                "ifcn_member": True,
                "languages": ["Hindi", "Punjabi"],
            },
            {
                "name": "Fact Crescendo",
                "url": "https://www.factcrescendo.com",
                "country": "India",
                "ifcn_member": True,
                "languages": ["English", "Hindi", "Marathi", "Tamil"],
            },
            {
                "name": "India Check",
                "url": "https://www.indiacheck.org",
                "country": "India",
                "ifcn_member": False,
                "languages": ["English"],
            },
            {
                "name": "Snopes",
                "url": "https://www.snopes.com",
                "country": "USA",
                "ifcn_member": True,
                "languages": ["English"],
            },
            {
                "name": "Reuters Fact Check",
                "url": "https://www.reuters.com/fact-check",
                "country": "International",
                "ifcn_member": True,
                "languages": ["English"],
            },
        ]
    }
