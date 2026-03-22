from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional

from backend.database import SessionLocal, TrackedAsset, HourlyOHLCV
from backend.services.ohlcv_service import sync_asset_hourly_ohlcv
from backend.services.cache import cache_get, cache_set

router = APIRouter(prefix="/api", tags=["assets"])


class AssetCreate(BaseModel):
    symbol: str
    type: str
    base: str
    quote: str
    is_default: Optional[bool] = False


class SyncRequest(BaseModel):
    symbols: Optional[List[str]] = None


@router.get("/assets")
def list_assets():
    db = SessionLocal()
    try:
        assets = db.query(TrackedAsset).all()
        return [
            {
                "id": a.id,
                "symbol": a.symbol,
                "type": a.type,
                "base": a.base,
                "quote": a.quote,
                "source": a.source,
                "is_default": a.is_default,
            }
            for a in assets
        ]
    finally:
        db.close()


@router.post("/assets", status_code=201)
def create_asset(payload: AssetCreate):
    db = SessionLocal()
    try:
        existing = db.query(TrackedAsset).filter(TrackedAsset.symbol == payload.symbol).first()
        if existing:
            raise HTTPException(status_code=409, detail=f"Asset '{payload.symbol}' already exists.")
        asset = TrackedAsset(
            symbol=payload.symbol,
            type=payload.type,
            base=payload.base,
            quote=payload.quote,
            source="yfinance",
            is_default=payload.is_default or False,
        )
        db.add(asset)
        db.commit()
        db.refresh(asset)
        return {
            "id": asset.id,
            "symbol": asset.symbol,
            "type": asset.type,
            "base": asset.base,
            "quote": asset.quote,
            "source": asset.source,
            "is_default": asset.is_default,
        }
    finally:
        db.close()


@router.post("/ohlcv/sync")
def sync_ohlcv(payload: SyncRequest = None):
    db = SessionLocal()
    try:
        if payload and payload.symbols:
            assets = db.query(TrackedAsset).filter(TrackedAsset.symbol.in_(payload.symbols)).all()
            found_symbols = {a.symbol for a in assets}
            for sym in payload.symbols:
                if sym not in found_symbols:
                    new_asset = TrackedAsset(
                        symbol=sym, type="crypto", base=sym.split("-")[0] if "-" in sym else sym,
                        quote="USD", source="yfinance", is_default=False
                    )
                    db.add(new_asset)
                    db.commit()
                    db.refresh(new_asset)
                    assets.append(new_asset)
        else:
            assets = db.query(TrackedAsset).filter(TrackedAsset.is_default == True).all()

        results = []
        for asset in assets:
            result = sync_asset_hourly_ohlcv(db, asset)
            results.append(result)

        return {"results": results}
    finally:
        db.close()


@router.get("/ohlcv/{symbol}")
def get_ohlcv_candles(symbol: str, limit: int = 168):
    cache_key = f"ohlcv:{symbol}:{limit}"
    cached = cache_get(cache_key)
    if cached:
        return cached
    db = SessionLocal()
    try:
        asset = db.query(TrackedAsset).filter(TrackedAsset.symbol == symbol).first()
        if not asset:
            raise HTTPException(status_code=404, detail=f"Asset '{symbol}' not found")
        rows = (
            db.query(HourlyOHLCV)
            .filter(HourlyOHLCV.asset_id == asset.id)
            .order_by(HourlyOHLCV.timestamp.desc())
            .limit(limit)
            .all()
        )
        rows = list(reversed(rows))
        candles = [
            {
                "t": r.timestamp.isoformat(),
                "o": r.open,
                "h": r.high,
                "l": r.low,
                "c": r.close,
                "v": r.volume,
            }
            for r in rows
        ]
        result = {"symbol": asset.symbol, "type": asset.type, "candles": candles}
        cache_set(cache_key, result, ex=300)
        return result
    finally:
        db.close()
