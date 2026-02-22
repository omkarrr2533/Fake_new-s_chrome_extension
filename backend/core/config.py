"""
SatyaCheck — Central Configuration
सत्य की जाँच | Loads all settings from environment variables (.env)
"""

from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # ── App ───────────────────────────────────────────────────────────────────
    APP_NAME: str = "SatyaCheck"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    # ── CORS ──────────────────────────────────────────────────────────────────
    # Chrome extensions use 'chrome-extension://<id>' as their origin
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "chrome-extension://*",
        "*",
    ]

    # ── Redis Cache ────────────────────────────────────────────────────────────
    REDIS_URL: str = "redis://localhost:6379"
    REDIS_CACHE_TTL_SECONDS: int = 86400  # 24 hours

    # ── Google Fact Check Explorer API ────────────────────────────────────────
    GOOGLE_FACTCHECK_API_KEY: str = ""
    GOOGLE_FACTCHECK_API_URL: str = (
        "https://factchecktools.googleapis.com/v1alpha1/claims:search"
    )

    # ── SerpAPI (Reverse Image Search) ────────────────────────────────────────
    SERP_API_KEY: str = ""

    # ── Domain Intelligence ────────────────────────────────────────────────────
    WHOIS_TIMEOUT_SECONDS: int = 5

    # ── HuggingFace Model IDs ──────────────────────────────────────────────────
    ROBERTA_MODEL_ID: str = "roberta-large-mnli"
    BERT_MODEL_ID: str = "bert-base-uncased"

    # ── Vision Model ──────────────────────────────────────────────────────────
    VGG19_WEIGHTS: str = "imagenet"

    # ── Detection Thresholds ──────────────────────────────────────────────────
    FAKE_CONFIDENCE_THRESHOLD: float = 0.75
    SUSPICIOUS_CONFIDENCE_THRESHOLD: float = 0.45
    DEEPFAKE_THRESHOLD: float = 0.50
    EMOTIONAL_BIAS_THRESHOLD: float = 0.60
    CLICKBAIT_THRESHOLD: float = 0.55

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
