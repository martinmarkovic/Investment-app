"""Centralised cache using FakeRedis (swap for redis.Redis() in production)."""
import fakeredis
import json
from typing import Optional, Any

_redis = None

def get_redis():
    global _redis
    if _redis is None:
        _redis = fakeredis.FakeRedis()
    return _redis

def cache_get(key: str) -> Optional[Any]:
    r = get_redis()
    val = r.get(key)
    return json.loads(val) if val else None

def cache_set(key: str, value: Any, ex: int = 3600):
    r = get_redis()
    r.set(key, json.dumps(value), ex=ex)

def cache_close():
    global _redis
    if _redis is not None:
        _redis.close()
        _redis = None
