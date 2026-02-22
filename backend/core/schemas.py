"""
SatyaCheck — Pydantic Schemas
सत्य की जाँच

Defines all request/response data models used by the API.
These are the contracts between the frontend Chrome Extension
and the backend FastAPI server.
"""

from pydantic import BaseModel, HttpUrl, Field
from typing import List, Optional, Literal
from enum import Enum


# ═══════════════════════════════════════════════════════════════════════════════
# ENUMS
# ═══════════════════════════════════════════════════════════════════════════════

class RiskLevel(str, Enum):
    TRUSTWORTHY = "TRUSTWORTHY"
    BE_CAREFUL  = "BE CAREFUL"
    MISLEADING  = "MISLEADING"
    FAKE_NEWS   = "FAKE NEWS"


class LayerStatus(str, Enum):
    PASS = "pass"
    WARN = "warn"
    FAIL = "fail"


class Severity(str, Enum):
    LOW    = "low"
    MEDIUM = "medium"
    HIGH   = "high"


# ═══════════════════════════════════════════════════════════════════════════════
# REQUEST
# ═══════════════════════════════════════════════════════════════════════════════

class AnalyzeRequest(BaseModel):
    """
    Sent by the Chrome Extension popup when the user clicks 'Check This Page'.
    Contains the full page content scraped from the active tab.
    """
    url: str = Field(..., description="Full URL of the article being analysed")
    title: str = Field(..., description="Article headline / page title")
    body_text: str = Field(
        ...,
        min_length=50,
        description="Full article body text (stripped of HTML)"
    )
    image_urls: List[str] = Field(
        default=[],
        description="List of image URLs found in the article"
    )
    domain: str = Field(..., description="Root domain e.g. 'thehindu.com'")

    class Config:
        json_schema_extra = {
            "example": {
                "url": "https://www.thehindu.com/news/national/some-article",
                "title": "PM Inaugurates New Highway Connecting 3 States",
                "body_text": "The Prime Minister inaugurated a new 450-km highway...",
                "image_urls": ["https://www.thehindu.com/images/highway.jpg"],
                "domain": "thehindu.com",
            }
        }


# ═══════════════════════════════════════════════════════════════════════════════
# LAYER RESULTS
# ═══════════════════════════════════════════════════════════════════════════════

class RedFlag(BaseModel):
    """A suspicious sentence detected in the article text."""
    sentence: str
    reason: str
    severity: Severity


class Layer1Result(BaseModel):
    """
    Layer 1: Semantic Deep Learning
    RoBERTa-Large NLI + Stance Detection + Emotional Bias
    """
    status: LayerStatus
    confidence_score: float = Field(..., ge=0.0, le=1.0)
    stance_alignment: float = Field(
        ..., ge=-1.0, le=1.0,
        description="1.0 = headline fully matches body. -1.0 = headline contradicts body."
    )
    emotional_bias: float = Field(..., ge=0.0, le=1.0)
    clickbait_score: float = Field(..., ge=0.0, le=1.0)
    red_flags: List[RedFlag] = []


class ManipulationIndicator(BaseModel):
    description: str
    confidence: float = Field(..., ge=0.0, le=1.0)


class Layer2Result(BaseModel):
    """
    Layer 2: Multimodal Image Verification
    VGG-19 visual features + EXIF forensics + Reverse Image Search
    """
    status: LayerStatus
    image_found: bool
    reverse_search_match: bool = False
    image_age: Optional[str] = None
    deepfake_score: float = Field(0.0, ge=0.0, le=1.0)
    metadata_integrity: bool = True
    manipulation_indicators: List[str] = []


class FactCheckResult(BaseModel):
    """A single fact-check result from Google Fact Check Explorer."""
    claim: str
    rating: str
    publisher: str
    url: str


class Layer3Result(BaseModel):
    """
    Layer 3: Authority & Metadata Intelligence
    Domain forensics (WHOIS, SSL) + Google Fact Check API + Source Credibility
    """
    status: LayerStatus
    domain_age: str
    domain_age_months: int
    ssl_valid: bool
    fact_check_results: List[FactCheckResult] = []
    credibility_score: int = Field(..., ge=0, le=100)
    is_imposter: bool = False
    mimicked_domain: Optional[str] = None
    registrar: str = "Unknown"
    country: str = "Unknown"


class SHAPFeature(BaseModel):
    """A single SHAP feature contribution."""
    feature: str
    value: float     # SHAP value — positive = pushes toward fake
    description: str


class Layer4Result(BaseModel):
    """
    Layer 4: Explainable AI (XAI)
    SHAP-based explanation + Final verdict + Transparency note
    """
    overall_risk: RiskLevel
    confidence_score: float = Field(..., ge=0.0, le=100.0)
    explanation: str
    key_reasons: List[str]
    transparency_note: str
    recommendation: str
    shap_features: List[SHAPFeature] = []


# ═══════════════════════════════════════════════════════════════════════════════
# FINAL RESPONSE
# ═══════════════════════════════════════════════════════════════════════════════

class AnalysisResponse(BaseModel):
    """
    Complete analysis result returned to the Chrome Extension.
    Contains results from all 7 layers.
    """
    url: str
    title: str
    domain: str
    analyzed_at: str
    cached: bool = False
    processing_time_ms: Optional[float] = None

    layer1: Layer1Result
    layer2: Layer2Result
    layer3: Layer3Result
    layer4: Layer4Result
    layer5: dict = Field(default_factory=dict, description="Citation network & author analysis")
    layer6: dict = Field(default_factory=dict, description="Indian language MuRIL analysis")
    layer7: dict = Field(default_factory=dict, description="Continuous learning & benchmark data")


class FactCheckRequest(BaseModel):
    """Standalone fact-check request for a specific claim."""
    claim: str = Field(..., min_length=10)
    language_code: str = "en"


class HealthResponse(BaseModel):
    status: str
    version: str
    models: dict
    cache: dict
    uptime_seconds: float
