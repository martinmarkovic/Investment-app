import sqlite3

conn = sqlite3.connect("stock_data.db")
cursor = conn.cursor()

print("=" * 60)
print("DATABASE INSPECTION")
print("=" * 60)

# 1. List all tables
cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
tables = cursor.fetchall()
print(f"\n✓ Found {len(tables)} table(s):")
for table in tables:
    print(f"  - {table[0]}")

# 2. Check if combined_stock_data exists
cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='combined_stock_data';")
result = cursor.fetchone()

if result:
    print("\n✓ Table 'combined_stock_data' EXISTS")
    
    # 3. Check row count
    cursor.execute("SELECT COUNT(*) FROM combined_stock_data;")
    count = cursor.fetchone()[0]
    print(f"✓ Table has {count} rows")
    
    # 4. Show all columns
    cursor.execute("PRAGMA table_info(combined_stock_data);")
    columns = cursor.fetchall()
    print(f"\n✓ Table has {len(columns)} columns:")
    for col in columns:
        print(f"  - {col[1]:30} {col[2]:10} (nullable: {not col[3]})")
    
    # 5. Show sample data
    print("\n✓ Sample data (first row):")
    cursor.execute("SELECT * FROM combined_stock_data LIMIT 1;")
    sample = cursor.fetchone()
    if sample:
        print(f"  First row has {len(sample)} values")
    else:
        print("  ✗ No data in table!")
        
else:
    print("\n✗ Table 'combined_stock_data' does NOT exist")
    print("\n⚠ This is why main.py fails!")

print("\n" + "=" * 60)
conn.close()
