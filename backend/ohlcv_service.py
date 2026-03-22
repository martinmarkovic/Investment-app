"""Backwards-compatibility shim. Logic moved to backend/services/ohlcv_service.py."""
from backend.services.ohlcv_service import fetch_hourly_ohlcv_yf, sync_asset_hourly_ohlcv

__all__ = ["fetch_hourly_ohlcv_yf", "sync_asset_hourly_ohlcv"]
