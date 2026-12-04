import os
import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from xgboost import XGBRegressor

# 1. Load the 24-month ex-showroom price history
df = pd.read_csv("data/price_history.csv")
df["date"] = pd.to_datetime(df["date"])
df = df.sort_values(["brand", "model", "date"]).reset_index(drop=True)

# 2. Engineer Time-Series Features (per bike)
df["prev_month_price"] = df.groupby(["brand", "model"])["ex_showroom_price"].shift(1)
df["rolling_3m_avg"] = (
    df.groupby(["brand", "model"])["ex_showroom_price"]
    .transform(lambda x: x.shift(1).rolling(3, min_periods=1).mean())
)
df["target_next_month_price"] = df.groupby(["brand", "model"])["ex_showroom_price"].shift(-1)

# Drop rows where lag or target is missing (first & last month of each bike)
train_df = df.dropna(subset=["prev_month_price", "target_next_month_price"]).copy()

features = ["brand", "model", "year", "month", "ex_showroom_price", "prev_month_price", "rolling_3m_avg"]
X = train_df[features]
y = train_df["target_next_month_price"]

# 3. Train/Test Split
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# 4. Build Preprocessing + XGBoost Pipeline
preprocessor = ColumnTransformer(
    transformers=[
        ("cat", OneHotEncoder(handle_unknown="ignore"), ["brand", "model"]),
        ("num", "passthrough", ["year", "month", "ex_showroom_price", "prev_month_price", "rolling_3m_avg"]),
    ]
)

model = Pipeline(
    steps=[
        ("preprocessor", preprocessor),
        ("regressor", XGBRegressor(n_estimators=200, learning_rate=0.05, max_depth=6, random_state=42)),
    ]
)

# 5. Train & Evaluate
print("Training XGBoost price forecasting model...")
model.fit(X_train, y_train)

preds = model.predict(X_test)
mae = mean_absolute_error(y_test, preds)
r2 = r2_score(y_test, preds)
print(f"Model Evaluation -> MAE: ₹{mae:,.2f} | R² Score: {r2:.4f}")

# 6. Save the Trained Pipeline
os.makedirs("models", exist_ok=True)
model_path = "models/price_forecaster.joblib"
joblib.dump(model, model_path)
print(f"Saved trained model to {model_path}")

# 7. Buy Score Calculation Function (0 to 100)
def calculate_buy_score(current_price, predicted_next_price, hist_min, hist_max):
    # Component 1: Historical position (100 if at historical low, 0 if at historical high)
    if hist_max == hist_min:
        hist_score = 50.0
    else:
        hist_score = (1 - (current_price - hist_min) / (hist_max - hist_min)) * 100

    # Component 2: Forecast signal (higher score if price is predicted to rise next month)
    pct_change = ((predicted_next_price - current_price) / current_price) * 100
    # Maps -3% drop -> 0, 0% flat -> 50, +3% hike -> 100
    forecast_score = np.clip(50 + (pct_change * 16.67), 0, 100)

    # Weighted final score (60% historical position + 40% ML future forecast)
    final_score = int(round(0.6 * hist_score + 0.4 * forecast_score))
    final_score = int(np.clip(final_score, 0, 100))

    if final_score >= 80:
        advice = "Prime Time to Buy — Price is near its 24-month low or expected to rise next month."
    elif final_score >= 60:
        advice = "Not the best time to buy — you can wait until the price drops."
    else:
        advice = "Hold Off — Price is near its peak; wait for a steeper drop before buying."

    return final_score, advice

# 8. Quick Sanity Test on One Bike
sample_bike = df.groupby(["brand", "model"]).tail(1).iloc[0]
bike_hist = df[(df["brand"] == sample_bike["brand"]) & (df["model"] == sample_bike["model"])]

sample_input = pd.DataFrame([{
    "brand": sample_bike["brand"],
    "model": sample_bike["model"],
    "year": sample_bike["year"],
    "month": sample_bike["month"],
    "ex_showroom_price": sample_bike["ex_showroom_price"],
    "prev_month_price": bike_hist.iloc[-2]["ex_showroom_price"],
    "rolling_3m_avg": sample_bike["rolling_3m_avg"],
}])

pred_next = float(model.predict(sample_input)[0])
score, advice = calculate_buy_score(
    current_price=sample_bike["ex_showroom_price"],
    predicted_next_price=pred_next,
    hist_min=bike_hist["ex_showroom_price"].min(),
    hist_max=bike_hist["ex_showroom_price"].max(),
)

print(f"\nSample Test -> {sample_bike['brand']} {sample_bike['model']}")
print(f"  Current Ex-Showroom:   ₹{sample_bike['ex_showroom_price']:,.0f}")
print(f"  Predicted Next Month:  ₹{pred_next:,.0f}")
print(f"  Buy Score:             {score}/100 ({advice})")