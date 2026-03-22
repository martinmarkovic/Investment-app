"""Market Data Router — Phase 1+ placeholder.
Will expose CCXT-backed endpoints for live prices, orderbook, trades."""
from fastapi import APIRouter
router = APIRouter(prefix="/api/market", tags=["market_data"])
# TODO Phase 1: implement live market data endpoints via CCXT
