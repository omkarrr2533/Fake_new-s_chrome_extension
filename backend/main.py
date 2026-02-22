"""
SatyaCheck Backend — FastAPI Server
सत्य की जाँच | India's AI-Powered Fake News Detector

Entry point for the SatyaCheck backend.
Hosts the 4-layer misinformation detection pipeline.

Run with:
    uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from api.routes import analyze, factcheck, health
from models.model_loader import ModelLoader
from cache.redis_client import RedisClient
from core.config import settings

# ─── Logging ──────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
)
logger = logging.getLogger("satyacheck")


# ─── Startup / Shutdown ───────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load all heavy models on startup, clean up on shutdown."""
    logger.info("🚀 SatyaCheck starting up...")

    # Load NLP and Vision models into memory
    await ModelLoader.load_all()
    logger.info("✅ All AI models loaded successfully.")

    # Ping Redis
    await RedisClient.ping()
    logger.info("✅ Redis cache connected.")

    yield  # App runs here

    logger.info("🛑 SatyaCheck shutting down...")
    await RedisClient.close()


# ─── App Instance ─────────────────────────────────────────────────────────────
app = FastAPI(
    title="SatyaCheck API",
    description=(
        "सत्य की जाँच — India's AI Fake News Detector\n\n"
        "Hybrid Transformer-Ensemble Architecture with 4-layer verification:\n"
        "- Layer 1: Semantic Deep Learning (RoBERTa-Large)\n"
        "- Layer 2: Multimodal Image Verification (VGG-19 + BERT)\n"
        "- Layer 3: Authority & Metadata Intelligence\n"
        "- Layer 4: Explainable AI (SHAP)\n"
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ─── CORS (allow Chrome Extension origin) ─────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routers ─────────────────────────────────────────────────────────────────
app.include_router(health.router, prefix="/health", tags=["Health"])
app.include_router(analyze.router, prefix="/api/v1", tags=["Analysis"])
app.include_router(factcheck.router, prefix="/api/v1", tags=["Fact Check"])


# ─── Root ─────────────────────────────────────────────────────────────────────
@app.get("/", tags=["Root"])
async def root():
    return {
        "service": "SatyaCheck",
        "tagline": "सत्य की जाँच — Verify Before You Share",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
    }
