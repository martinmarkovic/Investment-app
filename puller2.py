import sqlite3
import pandas as pd
import yfinance as yf
import requests
import sys
from io import StringIO

# Silence yfinance spam
import logging
logging.getLogger('yfinance').setLevel(logging.CRITICAL)

print("=" * 60)
print("DEBUG DATA PULL - 10 STOCKS ONLY")
print("=" * 60)

try:
    # Step 1: Connect to database
    print("\n[1/5] Connecting to database...")
    conn = sqlite3.connect("stock_data.db")
    print("  OK - Connected")
    
    # Step 2: Get tickers from Wikipedia
    print("\n[2/5] Fetching S&P 500 list from Wikipedia...")
    url = "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies"
    headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
    
    response = requests.get(url, headers=headers)
    # Pass text directly as string, not bytes
    tables = pd.read_html(StringIO(response.text))
    table = tables[0]
    
    tickers = table[~table["Symbol"].str.contains(r"\.")]["Symbol"].tolist()[:10]
    print(f"  OK - Got {len(tickers)} tickers: {tickers}")
    
    # Step 3: Download price data
    print("\n[3/5] Downloading price data (30-60 seconds)...")
    sys.stdout.flush()
    
    data = yf.download(
        tickers, 
        period="1y", 
        interval="1d", 
        group_by="ticker", 
        auto_adjust=True, 
        progress=False,
    )
    
    print(f"  OK - Downloaded data shape: {data.shape}")
    
    # Transform data
    if len(tickers) == 1:
        quant_data = data.reset_index()
        quant_data['Ticker'] = tickers[0]
    else:
        quant_data = data.stack(level=0).reset_index().rename(columns={"level_1": "Ticker"})
    
    print(f"  OK - Transformed to {len(quant_data)} rows")
    
    # Save to database
    quant_data.to_sql("stock_data", conn, if_exists="replace", index=False)
    print(f"  OK - Saved to 'stock_data' table")
    
    # Step 4: Download company info
    print("\n[4/5] Downloading company information...")
    stock_information = []
    
    for i, ticker in enumerate(tickers, 1):
        print(f"  [{i}/{len(tickers)}] {ticker}...", end='', flush=True)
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
            print(f" SKIP")
    
    qual_data = pd.DataFrame(stock_information)
    qual_data.to_sql("stock_information", conn, if_exists="replace", index=False)
    print(f"  OK - Saved {len(qual_data)} company records")
    
    # Step 5: Process indicators
    print("\n[5/5] Calculating technical indicators...")
    from backend.data_manipulation import process_stock_data
    process_stock_data(conn)
    print("  OK - Indicators calculated")
    
    conn.commit()
    conn.close()
    
    print("\n" + "=" * 60)
    print("[SUCCESS] DATABASE SETUP COMPLETE!")
    print("=" * 60)
    print("\nRun: python check_db.py")
    
except Exception as e:
    print(f"\n\n[ERROR] Something went wrong")
    print(f"Error type: {type(e).__name__}")
    try:
        print(f"Message: {str(e)[:200]}")
    except:
        pass
    import traceback
    traceback.print_exc()
