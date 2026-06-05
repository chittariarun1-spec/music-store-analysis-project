"""
db_setup.py – Load cleaned CSV into SQLite database.
Run: py -3.11 db_setup.py
"""
import os
import sqlite3
import pandas as pd

BASE      = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(BASE, "dataset", "cleaned_music_store.csv")
DB_PATH   = os.path.join(os.path.dirname(os.path.abspath(__file__)), "music_store.db")

df = pd.read_csv(DATA_PATH)

conn = sqlite3.connect(DB_PATH)
df.to_sql("music_sales", conn, if_exists="replace", index=False)

# ─── Create summary views ────────────────────────────────────────────────────
conn.execute("DROP VIEW IF EXISTS top_songs_view")
conn.execute("""
    CREATE VIEW top_songs_view AS
    SELECT song_name, SUM(sales) AS total_sales, SUM(revenue) AS total_revenue
    FROM music_sales
    GROUP BY song_name
    ORDER BY total_sales DESC
    LIMIT 10
""")

conn.execute("DROP VIEW IF EXISTS top_artists_view")
conn.execute("""
    CREATE VIEW top_artists_view AS
    SELECT artist, SUM(sales) AS total_sales, SUM(revenue) AS total_revenue
    FROM music_sales
    GROUP BY artist
    ORDER BY total_revenue DESC
    LIMIT 10
""")

conn.commit()
conn.close()
print(f"✅ Database created → {DB_PATH}  ({len(df)} rows loaded)")
