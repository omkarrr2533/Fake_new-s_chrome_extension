"""
SatyaCheck — Redis Cache Client
सत्य की जाँच

Provides async Redis get/set/delete for previously analysed articles.

Why Redis?
  - Viral fake news articles get analysed by thousands of users
  - Redis lets us return INSTANT results for already-seen articles
  - TTL of 24 hours keeps the cache fresh

Cache key format:
  satyacheck:article:<sha256_of_url>
"""

import hashlib
import json
import logging
from typing import Optional, Any

import aioredis

from core.config import settings

logger = logging.getLogger("satyacheck.cache")

# Module-level Redis connection (shared across requests)
_redis: Optional[aioredis.Redis] = None


class RedisClient:

    @classmethod
    async def connect(cls) -> None:
        """Open the Redis connection pool."""
        global _redis
        try:
            _redis = await aioredis.from_url(
                settings.REDIS_URL,
                encoding="utf-8",
                decode_responses=True,
                max_connections=20,
            )
            logger.info(f"✅ Redis connected: {settings.REDIS_URL}")
        except Exception as exc:
            logger.warning(f"⚠️  Redis unavailable — running without cache: {exc}")
            _redis = None

    @classmethod
    async def ping(cls) -> None:
        """Ping Redis (called at startup). Initialises connection if needed."""
        await cls.connect()
        if _redis:
            try:
                await _redis.ping()
                logger.info("✅ Redis PING successful.")
            except Exception as exc:
                logger.warning(f"⚠️  Redis PING failed: {exc}")

    @classmethod
    async def close(cls) -> None:
        """Close the Redis connection (called at shutdown)."""
        global _redis
        if _redis:
            await _redis.close()
            logger.info("🛑 Redis connection closed.")

    # ── Key helpers ──────────────────────────────────────────────────────────

    @staticmethod
    def _make_key(url: str) -> str:
        """
        Deterministic cache key from URL.
        sha256 ensures the key is fixed-length regardless of URL length.
        """
        url_hash = hashlib.sha256(url.strip().lower().encode()).hexdigest()
        return f"satyacheck:article:{url_hash}"

    # ── CRUD ─────────────────────────────────────────────────────────────────

    @classmethod
    async def get(cls, url: str) -> Optional[dict]:
        """
        Retrieve a previously cached analysis result for a URL.
        Returns None on cache miss or if Redis is unavailable.
        """
        if not _redis:
            return None

        try:
            key = cls._make_key(url)
            raw = await _redis.get(key)
            if raw:
                logger.info(f"✅ Cache HIT: {url[:60]}...")
                result = json.loads(raw)
                result["cached"] = True
                return result
            logger.info(f"ℹ️  Cache MISS: {url[:60]}...")
            return None

        except Exception as exc:
            logger.warning(f"⚠️  Redis GET error: {exc}")
            return None

    @classmethod
    async def set(cls, url: str, data: Any) -> None:
        """
        Store an analysis result in Redis with TTL.
        Silently skips if Redis is unavailable.
        """
        if not _redis:
            return

        try:
            key = cls._make_key(url)
            payload = json.dumps(data, default=str)
            await _redis.setex(
                key,
                settings.REDIS_CACHE_TTL_SECONDS,
                payload,
            )
            logger.info(f"✅ Cached result (TTL={settings.REDIS_CACHE_TTL_SECONDS}s): {url[:60]}...")

        except Exception as exc:
            logger.warning(f"⚠️  Redis SET error: {exc}")

    @classmethod
    async def delete(cls, url: str) -> None:
        """Invalidate a cached result (e.g., if fact-checkers update their rating)."""
        if not _redis:
            return

        try:
            key = cls._make_key(url)
            await _redis.delete(key)
            logger.info(f"🗑️  Cache invalidated: {url[:60]}...")
        except Exception as exc:
            logger.warning(f"⚠️  Redis DELETE error: {exc}")

    @classmethod
    async def get_stats(cls) -> dict:
        """Return basic Redis statistics for the health endpoint."""
        if not _redis:
            return {"status": "unavailable"}

        try:
            info = await _redis.info("stats")
            return {
                "status": "connected",
                "hits": info.get("keyspace_hits", 0),
                "misses": info.get("keyspace_misses", 0),
                "total_commands": info.get("total_commands_processed", 0),
            }
        except Exception:
            return {"status": "error"}
