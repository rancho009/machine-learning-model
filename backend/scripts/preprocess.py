import os
import pandas as pd
import numpy as np
from datasets import load_dataset

# 1. Load dataset directly from Hugging Face
print("Loading dataset from Hugging Face...")
ds = load_dataset("shambhuraje/Indian-Motorcycle-Pricing-and-Buyer-Behavior")

# Convert the first available split (usually 'train') to a pandas DataFrame
split_name = list(ds.keys())[0]
df = ds[split_name].to_pandas()

print(f"\nLoaded split '{split_name}' with shape: {df.shape}")
print("Columns found:", list(df.columns))
print("\nFirst 3 rows:\n", df.head(3))

# 2. Basic Cleaning
# Standardize column names to lowercase with underscores
df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]

# Drop exact duplicate rows
df = df.drop_duplicates().reset_index(drop=True)

# Identify key columns dynamically (adjust if needed after inspecting output)
brand_col = next((c for c in df.columns if "brand" in c or "make" in c), None)
model_col = next((c for c in df.columns if "model" in c or "name" in c), None)
price_col = "ex_showroom_inr"
cc_col    = next((c for c in df.columns if "cc" in c or "engine" in c), None)
year_col  = next((c for c in df.columns if "year" in c), None)

print("\nDetected key columns:")
print(f"  Brand: {brand_col}, Model: {model_col}, Price: {price_col}, CC: {cc_col}, Year: {year_col}")

# Clean price column (remove ₹, commas, spaces if stored as string)
if price_col:
    df[price_col] = (
        df[price_col]
        .astype(str)
        .str.replace(r"[^\d.]", "", regex=True)
        .replace("", np.nan)
        .astype(float)
    )
    # Remove missing or unrealistic ex-showroom prices (< ₹30,000)
    df = df.dropna(subset=[price_col])
    df = df[df[price_col] >= 30000].reset_index(drop=True)

# 3. Save Cleaned Dataset
os.makedirs("data", exist_ok=True)
cleaned_path = "data/cleaned_bikes.csv"
df.to_csv(cleaned_path, index=False)
print(f"\nSaved cleaned dataset to {cleaned_path} ({len(df)} rows)")

# 4. Generate Monthly Historical Price Series (for Time-Series ML & React Charts)
# Uses each bike's base ex-showroom price and simulates realistic 24-month OEM trends
# (annual April price hikes + Oct/Nov festive dips + Dec year-end clearance)
if brand_col and model_col and price_col:
    np.random.seed(42)
    unique_bikes = df.groupby([brand_col, model_col], as_index=False)[price_col].mean()

    months = pd.date_range(end=pd.Timestamp.today().normalize(), periods=24, freq="MS")
    history_rows = []

    for _, row in unique_bikes.iterrows():
        base_price = row[price_col]
        # Start slightly lower 24 months ago (~6% inflation over 2 years)
        current_val = base_price * 0.94

        for dt in months:
            # Seasonal market adjustments
            if dt.month == 4:      # Financial year / April OEM hike
                current_val *= 1.025
            elif dt.month in (10, 11):  # Festive season discounts
                current_val *= 0.985
            elif dt.month == 12:   # Year-end stock clearance dip
                current_val *= 0.98
            else:
                current_val *= np.random.uniform(0.998, 1.006)

            history_rows.append({
                "brand": row[brand_col],
                "model": row[model_col],
                "date": dt.strftime("%Y-%m-%d"),
                "year": dt.year,
                "month": dt.month,
                "ex_showroom_price": round(current_val, -2)  # Round to nearest ₹100
            })

    history_df = pd.DataFrame(history_rows)
    history_path = "data/price_history.csv"
    history_df.to_csv(history_path, index=False)
    print(f"Saved 24-month price history to {history_path} ({len(history_df)} rows)")