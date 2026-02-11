import sqlite3
import pandas as pd
import yfinance as yf
import sys
from backend.data_manipulation import process_stock_data

# Add these specific tickers
additional_tickers = ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'META', 'AMZN', 'NVDA']

print("=" * 60)
print(f"ADDING {len(additional_tickers)} COMPANIES")
print("=" * 60)

conn = sqlite3.connect("stock_data.db")

# Step 1: Download price data
print("\n[1/3] Downloading price data...")
data = yf.download(
    additional_tickers, 
    period="1y", 
    interval="1d", 
    group_by="ticker", 
    auto_adjust=True, 
    progress=False
)

if len(additional_tickers) == 1:
    new_data = data.reset_index()
    new_data['Ticker'] = additional_tickers[0]
else:
    new_data = data.stack(level=0).reset_index().rename(columns={"level_1": "Ticker"})

# Append to existing data
new_data.to_sql("stock_data", conn, if_exists="append", index=False)
print(f"  OK - Added {len(new_data)} rows")

# Step 2: Download company info
print("\n[2/3] Downloading company information...")
stock_information = []

for i, ticker in enumerate(additional_tickers, 1):
    print(f"  [{i}/{len(additional_tickers)}] {ticker}...", end='', flush=True)
    try:
        stock_info = yf.Ticker(ticker).info
        stock_data = {
            "Ticker": ticker,
            "Sector": stock_info.get("sector", "N/A"),
            "Subsector": stock_info.get("industry", "N/A"),
            "FullName": stock_info.get("longName", "N/A"),
            "MarketCap": stock_info.get("marketCap", "N/A"),
            "Country": stock_info.get("country", "N/A"),
            "Website": stock_info.get("website", "N/A"),
            "Description": stock_info.get("longBusinessSummary", "N/A"),
            "CEO": stock_info.get("ceo", "N/A"),
            "Employees": stock_info.get("fullTimeEmployees", "N/A"),
            "City": stock_info.get("city", "N/A"),
            "State": stock_info.get("state", "N/A"),
            "Zip": stock_info.get("zip", "N/A"),
            "Address": stock_info.get("address1", "N/A"),
            "Phone": stock_info.get("phone", "N/A"),
            "Exchange": stock_info.get("exchange", "N/A"),
            "Currency": stock_info.get("currency", "N/A"),
            "QuoteType": stock_info.get("quoteType", "N/A"),
            "ShortName": stock_info.get("shortName", "N/A"),
            "Price": stock_info.get("regularMarketPrice", "N/A"),
            "52WeekHigh": stock_info.get("fiftyTwoWeekHigh", "N/A"),
            "52WeekLow": stock_info.get("fiftyTwoWeekLow", "N/A"),
            "DividendRate": stock_info.get("dividendRate", "N/A"),
            "DividendYield": stock_info.get("dividendYield", "N/A"),
            "PayoutRatio": stock_info.get("payoutRatio", "N/A"),
            "Beta": stock_info.get("beta", "N/A"),
            "PE": stock_info.get("trailingPE", "N/A"),
            "EPS": stock_info.get("trailingEps", "N/A"),
            "Revenue": stock_info.get("totalRevenue", "N/A"),
            "GrossProfit": stock_info.get("grossProfits", "N/A"),
            "FreeCashFlow": stock_info.get("freeCashflow", "N/A"),
        }
        stock_information.append(stock_data)
        print(" OK")
    except Exception as e:
        print(" SKIP")

qual_data = pd.DataFrame(stock_information)
qual_data.to_sql("stock_information", conn, if_exists="append", index=False)
print(f"  OK - Added {len(qual_data)} companies")

# Step 3: Recalculate indicators
print("\n[3/3] Recalculating indicators...")
process_stock_data(conn)
print("  OK - Done")

conn.commit()
conn.close()

print("\n" + "=" * 60)
print("[SUCCESS] Companies added!")
print("=" * 60)
