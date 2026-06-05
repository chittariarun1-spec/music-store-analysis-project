"""
model.py – Train a Random Forest Regressor to predict song sales.
Run: py -3.11 model.py
"""
import os
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.preprocessing import LabelEncoder
import joblib

# ─── Paths ────────────────────────────────────────────────────────────────────
BASE       = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH  = os.path.join(BASE, "dataset", "cleaned_music_store.csv")
MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "song_prediction_model.pkl")
ENC_PATH   = os.path.join(os.path.dirname(os.path.abspath(__file__)), "label_encoders.pkl")

# ─── Load ─────────────────────────────────────────────────────────────────────
df = pd.read_csv(DATA_PATH)
print("Dataset shape:", df.shape)

# ─── Feature Engineering ──────────────────────────────────────────────────────
le_genre = LabelEncoder()
le_country = LabelEncoder()
df["genre_enc"]   = le_genre.fit_transform(df["genre"])
df["country_enc"] = le_country.fit_transform(df["country"])

encoders = {"genre": le_genre, "country": le_country}
joblib.dump(encoders, ENC_PATH)
print("✅ Label encoders saved →", ENC_PATH)

# ─── Features & Target ────────────────────────────────────────────────────────
FEATURES = ["streams", "rating", "release_year", "genre_enc", "country_enc"]
X = df[FEATURES]
y = df["sales"]

# ─── Split ────────────────────────────────────────────────────────────────────
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# ─── Random Forest ────────────────────────────────────────────────────────────
rf = RandomForestRegressor(n_estimators=200, random_state=42, n_jobs=-1)
rf.fit(X_train, y_train)
rf_preds = rf.predict(X_test)

rf_mae = mean_absolute_error(y_test, rf_preds)
rf_r2  = r2_score(y_test, rf_preds)
print(f"\n🌲 Random Forest  — MAE: {rf_mae:.2f}  |  R²: {rf_r2:.4f}")

# ─── Linear Regression (for comparison) ──────────────────────────────────────
lr = LinearRegression()
lr.fit(X_train, y_train)
lr_preds = lr.predict(X_test)

lr_mae = mean_absolute_error(y_test, lr_preds)
lr_r2  = r2_score(y_test, lr_preds)
print(f"📈 Linear Regr.   — MAE: {lr_mae:.2f}  |  R²: {lr_r2:.4f}")

# ─── Save best model ──────────────────────────────────────────────────────────
best_model = rf  # Random Forest usually wins
joblib.dump(best_model, MODEL_PATH)
print(f"\n✅ Model saved → {MODEL_PATH}")

# ─── Feature Importance ───────────────────────────────────────────────────────
importance = pd.Series(rf.feature_importances_, index=FEATURES).sort_values(ascending=False)
print("\n📊 Feature Importances:")
print(importance.to_string())
