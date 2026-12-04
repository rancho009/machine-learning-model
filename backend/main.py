from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "models" / "price_forecaster.joblib"
HISTORY_PATH = BASE_DIR / "data" / "price_history.csv"
CLEANED_PATH = BASE_DIR / "data" / "cleaned_bikes.csv"


def _normalize_key(brand: str, model: str) -> tuple[str, str]:
    """Return a normalized lookup key for matching brand and model names."""
    return (brand.strip().lower(), model.strip().lower())


def calculate_buy_score(
    current_price: float,
    predicted_next_price: float,
    hist_min: float,
    hist_max: float,
) -> tuple[int, str, str]:
    """Compute a 0-100 Buy Score (60% historical position + 40% ML forecast signal)."""
    if hist_max == hist_min:
        hist_score = 50.0
    else:
        hist_score = (1.0 - (current_price - hist_min) / (hist_max - hist_min)) * 100.0

    pct_change = ((predicted_next_price - current_price) / current_price) * 100.0
    forecast_score = float(np.clip(50.0 + (pct_change * 16.67), 0.0, 100.0))

    final_score = int(np.clip(round(0.6 * hist_score + 0.4 * forecast_score), 0, 100))

    if final_score >= 80:
        return (
            final_score,
            "BUY_NOW",
            "Prime Time to Buy — Price is near its 24-month low or expected to rise next month.",
        )
    if final_score >= 60:
        return (
            final_score,
            "WAIT",
            "Not the best time to buy — you can wait until the price drops.",
        )
    return (
        final_score,
        "WAIT",
        "Hold Off — Price is near its peak; wait for a steeper drop before buying.",
    )


def _build_catalog_and_maps(
    history_df: pd.DataFrame,
    cleaned_df: pd.DataFrame,
) -> tuple[list[dict[str, Any]], dict[tuple[str, str], dict[str, Any]], dict[tuple[str, str], pd.DataFrame]]:
    """Precompute sorted bike catalog, specs lookup, and sorted history slices."""
    specs_grouped = (
        cleaned_df.groupby(["brand", "model"], as_index=False)
        .agg(
            cc=("cc", "first"),
            segment=("segment", "first"),
            mileage_kmpl=("mileage_kmpl", "mean"),
            top_speed_kmh=("top_speed_kmh", "mean"),
            fuel_tank_liters=("fuel_tank_liters", "mean"),
        )
    )

    specs_map: dict[tuple[str, str], dict[str, Any]] = {}
    for _, row in specs_grouped.iterrows():
        key = _normalize_key(str(row["brand"]), str(row["model"]))
        specs_map[key] = {
            "brand": str(row["brand"]),
            "model": str(row["model"]),
            "cc": int(round(float(row["cc"]))),
            "segment": str(row["segment"]),
            "mileage_kmpl": round(float(row["mileage_kmpl"]), 1),
            "top_speed_kmh": round(float(row["top_speed_kmh"]), 1),
            "fuel_tank_liters": round(float(row["fuel_tank_liters"]), 1),
        }

    history_df = history_df.copy()
    history_df["date_str"] = history_df["date"].astype(str)
    history_df["date_dt"] = pd.to_datetime(history_df["date"])
    history_df = history_df.sort_values(["brand", "model", "date_dt"]).reset_index(drop=True)

    history_map: dict[tuple[str, str], pd.DataFrame] = {}
    bikes_catalog: list[dict[str, Any]] = []

    for (brand, model), group in history_df.groupby(["brand", "model"], sort=True):
        sorted_group = group.sort_values("date_dt").reset_index(drop=True)
        key = _normalize_key(str(brand), str(model))
        history_map[key] = sorted_group

        spec = specs_map.get(key, {})
        latest_price = float(sorted_group.iloc[-1]["ex_showroom_price"])
        bikes_catalog.append(
            {
                "brand": str(brand),
                "model": str(model),
                "cc": spec.get("cc"),
                "segment": spec.get("segment"),
                "latest_price": latest_price,
            }
        )

    bikes_catalog.sort(key=lambda item: (item["brand"].lower(), item["model"].lower()))
    return bikes_catalog, specs_map, history_map


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load ML pipeline and datasets once at application startup."""
    app.state.model = joblib.load(MODEL_PATH)
    history_df = pd.read_csv(HISTORY_PATH)
    cleaned_df = pd.read_csv(CLEANED_PATH)
    catalog, specs_map, history_map = _build_catalog_and_maps(history_df, cleaned_df)
    app.state.bikes_catalog = catalog
    app.state.specs_map = specs_map
    app.state.history_map = history_map
    yield


app = FastAPI(
    title="VehicleML Bike Price Forecaster API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/bikes")
def get_bikes() -> list[dict[str, Any]]:
    """Return a sorted list of all unique bikes with basic specs and latest price."""
    return app.state.bikes_catalog


@app.get("/predict")
def predict_bike_price(
    brand: str = Query(..., min_length=1, description="Motorcycle brand name"),
    model: str = Query(..., min_length=1, description="Motorcycle model name"),
) -> dict[str, Any]:
    """Forecast next month's ex-showroom price and return Buy Score + 24-month history."""
    key = _normalize_key(brand, model)
    bike_hist = app.state.history_map.get(key)
    spec_entry = app.state.specs_map.get(key)

    if bike_hist is None or bike_hist.empty or spec_entry is None:
        raise HTTPException(
            status_code=404,
            detail=f"Bike '{brand} {model}' not found.",
        )

    canonical_brand = spec_entry["brand"]
    canonical_model = spec_entry["model"]
    latest_row = bike_hist.iloc[-1]
    prices = bike_hist["ex_showroom_price"].astype(float)

    current_price = float(latest_row["ex_showroom_price"])
    # Match train_model.py: prev_month_price = shift(1), rolling_3m_avg = shift(1).rolling(3).mean()
    prev_month_price = float(prices.iloc[-2]) if len(prices) >= 2 else current_price
    rolling_3m_avg = float(prices.iloc[:-1].tail(3).mean()) if len(prices) >= 2 else current_price

    feature_row = pd.DataFrame(
        [
            {
                "brand": canonical_brand,
                "model": canonical_model,
                "year": int(latest_row["year"]),
                "month": int(latest_row["month"]),
                "ex_showroom_price": current_price,
                "prev_month_price": prev_month_price,
                "rolling_3m_avg": rolling_3m_avg,
            }
        ]
    )

    predicted_next_price = round(float(app.state.model.predict(feature_row)[0]), 2)
    price_change_pct = round(((predicted_next_price - current_price) / current_price) * 100.0, 2)
    hist_min = float(prices.min())
    hist_max = float(prices.max())

    buy_score, status, advice = calculate_buy_score(
        current_price=current_price,
        predicted_next_price=predicted_next_price,
        hist_min=hist_min,
        hist_max=hist_max,
    )

    history_points = [
        {
            "date": str(row["date_str"]),
            "price": float(row["ex_showroom_price"]),
            "is_forecast": False,
        }
        for _, row in bike_hist.iterrows()
    ]
    next_month_date = (latest_row["date_dt"] + pd.DateOffset(months=1)).strftime("%Y-%m-%d")
    history_points.append(
        {
            "date": next_month_date,
            "price": predicted_next_price,
            "is_forecast": True,
        }
    )

    return {
        "brand": canonical_brand,
        "model": canonical_model,
        "specs": {
            "cc": spec_entry["cc"],
            "segment": spec_entry["segment"],
            "mileage_kmpl": spec_entry["mileage_kmpl"],
            "top_speed_kmh": spec_entry["top_speed_kmh"],
            "fuel_tank_liters": spec_entry["fuel_tank_liters"],
        },
        "current_price": current_price,
        "predicted_next_month_price": predicted_next_price,
        "price_change_pct": price_change_pct,
        "hist_min": hist_min,
        "hist_max": hist_max,
        "buy_score": buy_score,
        "status": status,
        "advice": advice,
        "history": history_points,
    }
