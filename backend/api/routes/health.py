"""
SatyaCheck — /health Route
सत्य की जाँच

GET /health
  → Returns system health status including:
    - Model load status (RoBERTa, BERT, VGG-19)
    - Redis cache status
    - Server uptime
    - API version

Used by:
  - Chrome Extension to verify backend is reachable before analysis
  - Monitoring systems / alerting
  - Docker health checks
"""

import logging
import time
from fastapi import APIRouter
from fastapi.responses import ORJSONResponse

from models.model_loader import ModelLoader
from cache.redis_client import RedisClient
from core.config import settings

logger = logging.getLogger("satyacheck.routes.health")

router = APIRouter()

# Track server start time
_start_time = time.monotonic()


# ═══════════════════════════════════════════════════════════════════════════════
# GET /health
# ═══════════════════════════════════════════════════════════════════════════════

@router.get(
    "",
    response_class=ORJSONResponse,
    summary="Health check",
    description="Returns the current health status of the SatyaCheck backend.",
    tags=["Health"],
)
async def health_check() -> dict:
    """
    Full health check endpoint.
    Returns model load status, cache status, and uptime.
    """
    uptime = time.monotonic() - _start_time
    model_status = ModelLoader.status()
    cache_stats  = await RedisClient.get_stats()

    # Determine overall health
    models_ok = model_status.get("roberta", False)
    cache_ok  = cache_stats.get("status") == "connected"

    overall = "healthy" if models_ok else "degraded"

    return {
        "status": overall,
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "tagline": "सत्य की जाँच — Verify Before You Share",
        "uptime_seconds": round(uptime, 1),
        "models": {
            "roberta_large": "✅ loaded" if model_status.get("roberta") else "❌ not loaded",
            "bert_base":     "✅ loaded" if model_status.get("bert")    else "❌ not loaded",
            "vgg19":         "✅ loaded" if model_status.get("vgg19")   else "❌ not loaded",
            "device":        model_status.get("device", "cpu"),
        },
        "cache": {
            "status":  cache_stats.get("status", "unavailable"),
            "hits":    cache_stats.get("hits", 0),
            "misses":  cache_stats.get("misses", 0),
        },
        "capabilities": {
            "google_factcheck_api": bool(settings.GOOGLE_FACTCHECK_API_KEY),
            "reverse_image_search": bool(settings.SERP_API_KEY),
            "redis_cache":          cache_ok,
        },
    }


# ═══════════════════════════════════════════════════════════════════════════════
# GET /health/ping
# ═══════════════════════════════════════════════════════════════════════════════

@router.get(
    "/ping",
    response_class=ORJSONResponse,
    summary="Quick ping",
    description="Lightweight ping — just confirms the server is running.",
)
async def ping() -> dict:
    """Minimal health check — used by the Chrome Extension on popup open."""
    return {
        "status": "ok",
        "service": "SatyaCheck",
        "message": "सत्य की जाँच — Server is running",
    }
