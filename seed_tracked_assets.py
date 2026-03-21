#!/usr/bin/env python3
"""Seed default tracked assets into the database."""
from backend.database import SessionLocal, TrackedAsset

DEFAULT_ASSETS = [
    {"symbol": "XRP-USD",  "type": "crypto", "base": "XRP", "quote": "USD"},
    {"symbol": "XLM-USD",  "type": "crypto", "base": "XLM", "quote": "USD"},
    {"symbol": "XDC-USD",  "type": "crypto", "base": "XDC", "quote": "USD"},
    {"symbol": "BTC-USD",  "type": "crypto", "base": "BTC", "quote": "USD"},
    {"symbol": "SPY",      "type": "index",  "base": "SPX", "quote": "USD"},
    {"symbol": "GLD",      "type": "metal",  "base": "XAU", "quote": "USD"},
    {"symbol": "SLV",      "type": "metal",  "base": "XAG", "quote": "USD"},
]


def seed():
    session = SessionLocal()
    try:
        for item in DEFAULT_ASSETS:
            existing = session.query(TrackedAsset).filter(
                TrackedAsset.symbol == item["symbol"]
            ).first()
            if existing:
                print(f"  Already exists: {item['symbol']}")
                continue
            asset = TrackedAsset(
                symbol=item["symbol"],
                type=item["type"],
                base=item["base"],
                quote=item["quote"],
                source="yfinance",
                is_default=True,
            )
            session.add(asset)
            print(f"  Created: {item['symbol']}")
        session.commit()
        print("Seeding complete.")
    finally:
        session.close()


if __name__ == "__main__":
    seed()
