from datetime import datetime, timezone, timedelta
from typing import Optional
import pandas as pd
import yfinance as yf
from sqlalchemy import func
from sqlalchemy.orm import Session
from backend.database import HourlyOHLCV, TrackedAsset


def fetch_hourly_ohlcv_yf(symbol: str, start: Optional[datetime] = None) -> pd.DataFrame:
    """Fetch 1h OHLCV candles from yfinance."""
    now = datetime.now(timezone.utc)
    if start is None:
        fetch_start = now - timedelta(days=29)  # yfinance 1h limit ~30 days
    else:
        fetch_start = start - timedelta(hours=2)

    ticker = yf.Ticker(symbol)
    df = ticker.history(start=fetch_start, end=now, interval="1h")

    if df.empty:
        return pd.DataFrame(columns=["timestamp", "open", "high", "low", "close", "volume"])

    df = df.reset_index()
    # Normalize column names (yfinance returns 'Datetime' or 'Date')
    time_col = "Datetime" if "Datetime" in df.columns else "Date"
    df = df.rename(columns={
        time_col: "timestamp",
        "Open": "open",
        "High": "high",
        "Low": "low",
        "Close": "close",
        "Volume": "volume",
    })
    df = df[["timestamp", "open", "high", "low", "close", "volume"]]
    # Ensure timezone-aware UTC
    if df["timestamp"].dt.tz is None:
        df["timestamp"] = df["timestamp"].dt.tz_localize("UTC")
    else:
        df["timestamp"] = df["timestamp"].dt.tz_convert("UTC")
    # Strip tz info for SQLite storage (store as naive UTC)
    df["timestamp"] = df["timestamp"].dt.tz_localize(None)
    return df


def sync_asset_hourly_ohlcv(session: Session, asset: TrackedAsset) -> dict:
    """Sync hourly OHLCV for a single asset. Returns summary dict."""
    last_ts = session.query(func.max(HourlyOHLCV.timestamp)).filter(
        HourlyOHLCV.asset_id == asset.id
    ).scalar()

    df = fetch_hourly_ohlcv_yf(asset.symbol, start=last_ts)

    if df.empty:
        return {"symbol": asset.symbol, "new_rows": 0, "last_timestamp": last_ts.isoformat() if last_ts else None}

    if last_ts is not None:
        df = df[df["timestamp"] > last_ts]

    new_rows = 0
    for _, row in df.iterrows():
        record = HourlyOHLCV(
            asset_id=asset.id,
            timestamp=row["timestamp"].to_pydatetime() if hasattr(row["timestamp"], "to_pydatetime") else row["timestamp"],
            open=row["open"],
            high=row["high"],
            low=row["low"],
            close=row["close"],
            volume=row["volume"],
        )
        session.add(record)
        new_rows += 1

    try:
        session.commit()
    except Exception:
        session.rollback()
        raise

    new_last_ts = session.query(func.max(HourlyOHLCV.timestamp)).filter(
        HourlyOHLCV.asset_id == asset.id
    ).scalar()

    return {
        "symbol": asset.symbol,
        "new_rows": new_rows,
        "last_timestamp": new_last_ts.isoformat() if new_last_ts else None,
    }
