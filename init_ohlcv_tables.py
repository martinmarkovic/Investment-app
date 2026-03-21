#!/usr/bin/env python3
"""Run once to create new OHLCV tables in stock_data.db."""
from backend.database import Base, engine
Base.metadata.create_all(bind=engine)
print("Tables created successfully.")
