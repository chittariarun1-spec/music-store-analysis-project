"""
analysis.py – Data Cleaning + Exploratory Data Analysis
Run: py -3.11 analysis.py
"""
import os
import pandas as pd
import matplotlib
matplotlib.use("Agg")          # non-interactive backend (no GUI window needed)
import matplotlib.pyplot as plt
import seaborn as sns

# ─── Paths ────────────────────────────────────────────────────────────────────
BASE        = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_PATH    = os.path.join(BASE, "dataset", "music_store.csv")
CLEAN_PATH  = os.path.join(BASE, "dataset", "cleaned_music_store.csv")
VIS_DIR     = os.path.join(BASE, "visualizations")
os.makedirs(VIS_DIR, exist_ok=True)

# ─── 1. Load ──────────────────────────────────────────────────────────────────
df = pd.read_csv(RAW_PATH)
print("Raw shape:", df.shape)
print(df.head())

# ─── 2. Clean ─────────────────────────────────────────────────────────────────
df.drop_duplicates(inplace=True)
df.fillna(0, inplace=True)
df["sales"]   = df["sales"].astype(int)
df["streams"] = df["streams"].astype(int)
df.to_csv(CLEAN_PATH, index=False)
print(f"\n✅ Cleaned data saved → {CLEAN_PATH}  ({len(df)} rows)")

# ─── 3. Top Selling Songs ─────────────────────────────────────────────────────
top_songs = df.groupby("song_name")["sales"].sum().sort_values(ascending=False).head(10)
plt.figure(figsize=(12, 6))
sns.barplot(x=top_songs.values, y=top_songs.index,
            palette="viridis", hue=top_songs.index, legend=False)
plt.title("Top 10 Selling Songs", fontsize=14, fontweight="bold")
plt.xlabel("Total Sales")
plt.ylabel("Song")
plt.tight_layout()
plt.savefig(os.path.join(VIS_DIR, "top_songs.png"), dpi=150)
plt.close()
print("✅ Saved top_songs.png")

# ─── 4. Revenue by Genre (Pie) ────────────────────────────────────────────────
revenue = df.groupby("genre")["revenue"].sum()
plt.figure(figsize=(10, 6))
plt.pie(revenue, labels=revenue.index, autopct="%1.1f%%",
        colors=sns.color_palette("Set3", len(revenue)))
plt.title("Revenue by Genre", fontsize=14, fontweight="bold")
plt.tight_layout()
plt.savefig(os.path.join(VIS_DIR, "revenue_by_genre.png"), dpi=150)
plt.close()
print("✅ Saved revenue_by_genre.png")

# ─── 5. Sales Trend by Year ───────────────────────────────────────────────────
yearly = df.groupby("release_year")["sales"].sum()
plt.figure(figsize=(12, 5))
yearly.plot(marker="o", color="#6C63FF")
plt.title("Sales Trend by Year", fontsize=14, fontweight="bold")
plt.xlabel("Year")
plt.ylabel("Total Sales")
plt.grid(True, alpha=0.3)
plt.tight_layout()
plt.savefig(os.path.join(VIS_DIR, "sales_trend.png"), dpi=150)
plt.close()
print("✅ Saved sales_trend.png")

# ─── 6. Top Artists ───────────────────────────────────────────────────────────
top_artists = df.groupby("artist")["sales"].sum().sort_values(ascending=False).head(10)
plt.figure(figsize=(12, 6))
sns.barplot(x=top_artists.values, y=top_artists.index,
            palette="magma", hue=top_artists.index, legend=False)
plt.title("Top 10 Artists by Sales", fontsize=14, fontweight="bold")
plt.xlabel("Total Sales")
plt.ylabel("Artist")
plt.tight_layout()
plt.savefig(os.path.join(VIS_DIR, "top_artists.png"), dpi=150)
plt.close()
print("✅ Saved top_artists.png")

# ─── 7. Correlation Heatmap ───────────────────────────────────────────────────
corr = df.select_dtypes(include="number").corr()
plt.figure(figsize=(8, 6))
sns.heatmap(corr, annot=True, fmt=".2f", cmap="coolwarm", square=True)
plt.title("Correlation Heatmap", fontsize=14, fontweight="bold")
plt.tight_layout()
plt.savefig(os.path.join(VIS_DIR, "correlation_heatmap.png"), dpi=150)
plt.close()
print("✅ Saved correlation_heatmap.png")

# ─── 8. Country-wise Sales ────────────────────────────────────────────────────
country_sales = df.groupby("country")["revenue"].sum().sort_values(ascending=False)
plt.figure(figsize=(12, 5))
sns.barplot(x=country_sales.index, y=country_sales.values,
            palette="cool", hue=country_sales.index, legend=False)
plt.title("Revenue by Country", fontsize=14, fontweight="bold")
plt.xlabel("Country")
plt.ylabel("Total Revenue ($)")
plt.xticks(rotation=30)
plt.tight_layout()
plt.savefig(os.path.join(VIS_DIR, "country_revenue.png"), dpi=150)
plt.close()
print("✅ Saved country_revenue.png")

print("\n🎉 All visualizations saved to:", VIS_DIR)
