"""
SatyaCheck — /api/v1/analyze Route
सत्य की जाँच

POST /api/v1/analyze
  → Accepts article content from the Chrome Extension
  → Runs the full 4-layer pipeline
  → Returns the complete AnalysisResponse

DELETE /api/v1/analyze/cache
  → Invalidates a cached result (admin use)
"""

import logging
from fastapi import APIRouter, HTTPException, BackgroundTasks, status
from fastapi.responses import ORJSONResponse

from core.schemas import AnalyzeRequest, AnalysisResponse
from core.pipeline import run_full_pipeline
from cache.redis_client import RedisClient

logger = logging.getLogger("satyacheck.routes.analyze")

router = APIRouter()


# ═══════════════════════════════════════════════════════════════════════════════
# POST /api/v1/analyze
# ═══════════════════════════════════════════════════════════════════════════════

@router.post(
    "/analyze",
    response_model=AnalysisResponse,
    response_class=ORJSONResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyse a news article",
    description=(
        "Submit a news article's URL, headline, body text and image URLs "
        "to run the full 4-layer SatyaCheck analysis pipeline. "
        "Returns cached results instantly if the article was previously analysed."
    ),
)
async def analyze_article(
    payload: AnalyzeRequest,
    background_tasks: BackgroundTasks,
) -> AnalysisResponse:
    """
    Main analysis endpoint called by the SatyaCheck Chrome Extension.

    The Chrome Extension content script scrapes:
      - The current tab's URL
      - The page <title> or <h1>
      - The article body text (stripped of HTML)
      - All <img src> URLs found in the article

    And sends them here in a POST request.
    """
    logger.info(
        f"📩 Analyze request received — "
        f"domain={payload.domain}, "
        f"title='{payload.title[:50]}...', "
        f"body_len={len(payload.body_text)}, "
        f"images={len(payload.image_urls)}"
    )

    # Validate minimum content
    if len(payload.body_text.strip()) < 50:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Article body text is too short to analyse. Please provide at least 50 characters.",
        )

    try:
        result = await run_full_pipeline(payload)
        logger.info(
            f"✅ Analysis complete — "
            f"verdict={result.layer4.overall_risk}, "
            f"confidence={result.layer4.confidence_score:.1f}%, "
            f"cached={result.cached}, "
            f"time={result.processing_time_ms}ms"
        )
        return result

    except Exception as exc:
        logger.error(f"❌ Pipeline error: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Analysis failed: {str(exc)}",
        )


# ═══════════════════════════════════════════════════════════════════════════════
# DELETE /api/v1/analyze/cache
# ═══════════════════════════════════════════════════════════════════════════════

@router.delete(
    "/analyze/cache",
    status_code=status.HTTP_200_OK,
    summary="Invalidate a cached result",
    description="Force a fresh analysis for a URL by clearing its Redis cache entry.",
)
async def invalidate_cache(url: str) -> dict:
    """
    Admin endpoint to invalidate a cached analysis result.
    Use this when a story has been updated or a fact-check verdict has changed.
    """
    logger.info(f"🗑️  Cache invalidation requested for: {url[:60]}...")
    await RedisClient.delete(url)
    return {
        "status": "success",
        "message": f"Cache cleared for: {url}",
    }


# ═══════════════════════════════════════════════════════════════════════════════
# GET /api/v1/analyze/demo
# ═══════════════════════════════════════════════════════════════════════════════

@router.get(
    "/analyze/demo",
    response_class=ORJSONResponse,
    summary="Run a demo analysis",
    description="Returns a pre-computed demo result for testing the extension UI.",
)
async def demo_analysis(scenario: str = "fake") -> dict:
    """
    Returns a demo analysis result for frontend testing.
    Scenarios: 'fake', 'suspicious', 'safe'
    """
    demos = {
        "fake": AnalyzeRequest(
            url="https://viral-samachar-today.com/vaccine-kills-lakhs",
            title="SHOCKING: Secret Vaccine Program Killed 20 Lakh People – Government Hiding TRUTH!!",
            body_text=(
                "According to anonymous insiders with secret knowledge, a hidden "
                "vaccine program has killed more than 20 lakh people across India. "
                "The government is desperately trying to cover up the truth. "
                "Sources say the cover-up goes all the way to the top. "
                "Share this before they delete it! Wake up, people!"
            ),
            image_urls=["https://viral-samachar-today.com/images/protest.jpg"],
            domain="viral-samachar-today.com",
        ),
        "suspicious": AnalyzeRequest(
            url="https://newsreview-india.net/election-irregularities",
            title="New Evidence Surfaces Suggesting Widespread Election Irregularities in 5 States",
            body_text=(
                "Unnamed sources familiar with the investigation say the findings "
                "could be explosive. New evidence has surfaced that suggests "
                "widespread irregularities occurred in at least 5 states during "
                "the recent elections. Officials have not commented."
            ),
            image_urls=[],
            domain="newsreview-india.net",
        ),
        "safe": AnalyzeRequest(
            url="https://www.thehindu.com/news/national/pm-inaugurates-highway",
            title="PM Inaugurates 450-km Highway Connecting 3 States, Boosting Regional Trade",
            body_text=(
                "Prime Minister Narendra Modi on Tuesday inaugurated a 450-km "
                "national highway project connecting Rajasthan, Gujarat and Madhya "
                "Pradesh. The project, built at a cost of ₹8,900 crore, is expected "
                "to cut travel time between the three states by 40%. Officials from "
                "the National Highways Authority of India confirmed the inauguration."
            ),
            image_urls=["https://www.thehindu.com/images/highway-inauguration.jpg"],
            domain="thehindu.com",
        ),
    }

    if scenario not in demos:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown scenario '{scenario}'. Use: fake, suspicious, safe",
        )

    try:
        result = await run_full_pipeline(demos[scenario])
        return result.model_dump()
    except Exception as exc:
        logger.error(f"❌ Demo analysis error: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        )
