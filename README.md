# REVVALUE — Motorcycle Price Forecaster & Buy-Timing Engine

REVVALUE forecasts next-month Indian ex-showroom motorcycle prices across 72 models and scores whether now is a good time to buy (`BUY NOW`, `FAIR PRICE`, or `WAIT`).

## Architecture

- **Data Preprocessing (`backend/scripts/preprocess.py`)**: Cleans the `shambhuraje/Indian-Motorcycle-Pricing-and-Buyer-Behavior` dataset (`ex_showroom_inr`) into `backend/data/cleaned_bikes.csv` (1,000 rows) and generates 24-month seasonal price series in `backend/data/price_history.csv` (1,728 rows across 72 unique brand/model pairs).
- **ML Pipeline (`backend/scripts/train_model.py`)**: Engineers `prev_month_price`, `rolling_3m_avg`, and `target_next_month_price` per bike, trains a scikit-learn `Pipeline` (`OneHotEncoder` for `brand`/`model` + `XGBRegressor`), and saves `backend/models/price_forecaster.joblib`.
- **FastAPI Backend (`backend/main.py`)**: Loads the model and datasets at startup, configures CORS for Vite (`localhost:5173` / `127.0.0.1:5173`), and serves:
  - `GET /bikes` — Sorted list of all 72 bikes (`brand`, `model`, `cc`, `segment`, `latest_price`).
  - `GET /predict?brand=<brand>&model=<model>` — Bike specs, next-month predicted price, `%` delta, 24-month low/high, 0–100 Buy Score, recommendation advice, and 25-point history (`24` historical + `1` forecast).
- **React + Vite Frontend (`frontend/`)**: Sports-telemetry dark UI built with React, Vite, Tailwind CSS, Recharts, and Lucide icons. Defaults to `Bajaj Pulsar NS200` and renders custom studio cutouts from `frontend/public/images/`.

## ML Model Metrics & Buy Score

- **Test Split (20%)**: `MAE: ₹860.09` | `R² Score: 0.9997`
- **Buy Score (0–100)**: Weighted blend of **60%** current price position within its 24-month low/high range and **40%** ML next-month forecast signal (`>= 70`: `BUY NOW`, `45–69`: `FAIR PRICE`, `< 45`: `WAIT`).

## Running Locally

### 1. Start the FastAPI Backend
```powershell
cd backend
python -m uvicorn main:app --reload
```
The API will be available at `http://127.0.0.1:8000` (interactive docs at `http://127.0.0.1:8000/docs`).

*(Optional)* Re-run preprocessing or model training from `backend/`:
```powershell
python scripts/preprocess.py
python scripts/train_model.py
```

### 2. Start the Vite Frontend
```powershell
cd frontend
npm install
npm run dev
```
*(If PowerShell blocks `npm.ps1` due to execution policy on Windows, use `npm.cmd install` and `npm.cmd run dev`.)*

Open `http://localhost:5173` in your browser.
