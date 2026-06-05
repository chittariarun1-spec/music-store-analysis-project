"""
app.py – Flask Backend API
Run: py -3.11 app.py
Then open: http://127.0.0.1:5000
"""
import os
import sqlite3
import joblib
import pandas as pd
from flask import Flask, render_template, jsonify, request
from flask_cors import CORS

# ─── Paths ────────────────────────────────────────────────────────────────────
BASE_DIR   = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR   = os.path.dirname(BASE_DIR)
DATA_PATH  = os.path.join(ROOT_DIR, "dataset", "cleaned_music_store.csv")
MODEL_PATH = os.path.join(BASE_DIR, "song_prediction_model.pkl")
ENC_PATH   = os.path.join(BASE_DIR, "label_encoders.pkl")
DB_PATH    = os.path.join(BASE_DIR, "music_store.db")

app = Flask(__name__, template_folder="templates", static_folder="static")
CORS(app)

# ─── Load artefacts (lazy – only if they exist) ───────────────────────────────
df       = pd.read_csv(DATA_PATH) if os.path.exists(DATA_PATH) else pd.DataFrame()
model    = joblib.load(MODEL_PATH) if os.path.exists(MODEL_PATH) else None
encoders = joblib.load(ENC_PATH)   if os.path.exists(ENC_PATH)  else {}

# ─── Helper ───────────────────────────────────────────────────────────────────
def query_db(sql: str):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    rows = conn.execute(sql).fetchall()
    conn.close()
    return [dict(r) for r in rows]

# ─── Routes ───────────────────────────────────────────────────────────────────
@app.route("/")
def home():
    return render_template("index.html")

# --- KPI summary ---
@app.route("/api/kpi")
def kpi():
    if df.empty:
        return jsonify({"error": "No data"}), 500
    return jsonify({
        "total_songs":    int(df["song_name"].nunique()),
        "total_artists":  int(df["artist"].nunique()),
        "total_sales":    int(df["sales"].sum()),
        "total_revenue":  round(float(df["revenue"].sum()), 2),
        "avg_rating":     round(float(df["rating"].mean()), 2),
        "total_streams":  int(df["streams"].sum()),
    })

# --- Top Songs ---
@app.route("/api/top-songs")
def top_songs():
    top = df.groupby("song_name")["sales"].sum().sort_values(ascending=False).head(10)
    return jsonify({"songs": top.index.tolist(), "sales": top.values.tolist()})

# --- Top Artists ---
@app.route("/api/top-artists")
def top_artists():
    top = df.groupby("artist")["revenue"].sum().sort_values(ascending=False).head(10)
    return jsonify({"artists": top.index.tolist(), "revenue": top.round(2).values.tolist()})

# --- Genre Distribution ---
@app.route("/api/genre-distribution")
def genre_dist():
    g = df.groupby("genre")["revenue"].sum().sort_values(ascending=False)
    return jsonify({"genres": g.index.tolist(), "revenue": g.round(2).values.tolist()})

# --- Sales Trend by Year ---
@app.route("/api/sales-trend")
def sales_trend():
    t = df.groupby("release_year")["sales"].sum().sort_index()
    return jsonify({"years": t.index.tolist(), "sales": t.values.tolist()})

# --- Country Revenue ---
@app.route("/api/country-revenue")
def country_revenue():
    c = df.groupby("country")["revenue"].sum().sort_values(ascending=False)
    return jsonify({"countries": c.index.tolist(), "revenue": c.round(2).values.tolist()})

# --- Monthly streams heatmap data (genre x year) ---
@app.route("/api/genre-year-heatmap")
def genre_year_heatmap():
    pivot = df.pivot_table(values="sales", index="genre",
                           columns="release_year", aggfunc="sum", fill_value=0)
    return jsonify({
        "genres":  pivot.index.tolist(),
        "years":   pivot.columns.tolist(),
        "matrix":  pivot.values.tolist()
    })

# --- All songs (for search/filter table) ---
@app.route("/api/songs")
def songs():
    genre  = request.args.get("genre",  "")
    artist = request.args.get("artist", "")
    filtered = df.copy()
    if genre:
        filtered = filtered[filtered["genre"].str.lower() == genre.lower()]
    if artist:
        filtered = filtered[filtered["artist"].str.contains(artist, case=False, na=False)]
    cols = ["song_name","artist","genre","album","release_year","sales","streams","rating","revenue","country"]
    top50 = filtered.sort_values("sales", ascending=False).head(50)[cols]
    return jsonify(top50.to_dict(orient="records"))

# --- Filters meta ---
@app.route("/api/filters")
def filters():
    return jsonify({
        "genres":  sorted(df["genre"].unique().tolist()),
        "artists": sorted(df["artist"].unique().tolist()),
    })

# --- ML Prediction ---
@app.route("/api/predict", methods=["POST"])
def predict():
    if model is None:
        return jsonify({"error": "Model not trained yet. Run model.py first."}), 503
    data = request.get_json()
    try:
        streams  = float(data["streams"])
        rating   = float(data["rating"])
        year     = int(data["release_year"])
        genre    = data.get("genre", df["genre"].iloc[0])
        country  = data.get("country", df["country"].iloc[0])

        le_genre   = encoders.get("genre")
        le_country = encoders.get("country")

        # Handle unseen labels gracefully
        if genre not in le_genre.classes_:
            genre_enc = 0
        else:
            genre_enc = int(le_genre.transform([genre])[0])

        if country not in le_country.classes_:
            country_enc = 0
        else:
            country_enc = int(le_country.transform([country])[0])

        pred = model.predict([[streams, rating, year, genre_enc, country_enc]])
        predicted_sales = max(0, round(float(pred[0]), 2))
        predicted_revenue = round(predicted_sales * 1.5, 2)

        return jsonify({
            "predicted_sales":   predicted_sales,
            "predicted_revenue": predicted_revenue,
            "confidence":        "High" if predicted_sales > 10000 else "Medium" if predicted_sales > 5000 else "Low"
        })
    except (KeyError, ValueError) as e:
        return jsonify({"error": str(e)}), 400

if __name__ == "__main__":
    print("Music Store Analytics API running on http://127.0.0.1:5001")
    app.run(debug=True, host="0.0.0.0", port=5001)
