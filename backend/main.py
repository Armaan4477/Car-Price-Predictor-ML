import io
import json
import os
from typing import Any, Dict, List, Optional

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="Used Car Price Predictor API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "random_forest_final.joblib")
PREDICTIONS_CSV = os.path.join(BASE_DIR, "..", "random_forest_final_predictions.csv")
FEATURE_IMPORTANCE_CSV = os.path.join(BASE_DIR, "..", "random_forest_final_feature_importance.csv")
TUNING_RESULTS_CSV = os.path.join(BASE_DIR, "..", "random_forest_tuning_results.csv")
CAR_CATEGORIES_JSON = os.path.join(BASE_DIR, "..", "frontend", "public", "car_categories.json")

# Load the model at startup
try:
    model_package = joblib.load(MODEL_PATH)
    preprocessor = model_package["preprocessor"]
    model = model_package["model"]
    features = model_package["features"]
    MODEL_LOADED = True
except Exception as e:
    print(f"Error loading model: {e}")
    preprocessor = None
    model = None
    features = []
    MODEL_LOADED = False

# Load predictions CSV and precompute dashboards/filters/metadata
df_preds = pd.DataFrame()
filters_data: Dict[str, Dict[str, List[str]]] = {}
DASHBOARD_DATA: Dict[str, Any] = {}
METADATA: Dict[str, Any] = {
    "cities": ["Mumbai", "New Delhi", "Bengaluru", "Pune", "Hyderabad", "Chennai", "Kolkata", "Ahmedabad"],
    "fuel_types": ["Petrol", "Diesel", "CNG", "Electric", "Hybrid"],
    "transmissions": ["Manual", "Automatic"],
    "year_min": 2005,
    "year_max": 2025,
}

try:
    df_preds = pd.read_csv(PREDICTIONS_CSV)
    df_preds["Brand"] = df_preds["Car_Model"].apply(lambda x: x.split(" ")[0] if isinstance(x, str) else "")

    for brand in df_preds["Brand"].unique():
        brand_df = df_preds[df_preds["Brand"] == brand]
        models: Dict[str, List[str]] = {}
        for car_model in brand_df["Car_Model"].unique():
            model_df = brand_df[brand_df["Car_Model"] == car_model]
            models[car_model] = sorted(model_df["Car_Variant"].dropna().unique().tolist())
        filters_data[brand] = models

    # Enrich metadata from dataset + car_categories.json if available
    cities_set = set(df_preds["City"].dropna().astype(str).unique().tolist())
    if os.path.exists(CAR_CATEGORIES_JSON):
        try:
            with open(CAR_CATEGORIES_JSON, "r", encoding="utf-8") as f:
                cat_json = json.load(f)
                for c in cat_json.get("City", []):
                    cities_set.add(str(c))
        except Exception:
            pass

    METADATA = {
        "cities": sorted(cities_set),
        "fuel_types": sorted(df_preds["Fuel_Type"].dropna().astype(str).unique().tolist()),
        "transmissions": sorted(df_preds["Transmission_Type"].dropna().astype(str).unique().tolist()),
        "year_min": int(df_preds["Year"].min()),
        "year_max": int(df_preds["Year"].max()),
    }

    # Dashboard aggregates
    avg_price_by_brand = (
        df_preds.groupby("Brand")["Actual_Price_Lakhs"]
        .mean()
        .reset_index()
        .rename(columns={"Actual_Price_Lakhs": "AveragePrice"})
        .to_dict(orient="records")
    )
    fuel_type_dist = (
        df_preds["Fuel_Type"]
        .value_counts()
        .reset_index()
        .rename(columns={"count": "Count"})
        .to_dict(orient="records")
    )
    scatter_data = (
        df_preds[["KM_Driven", "Actual_Price_Lakhs", "Car_Model", "Year"]]
        .sample(n=min(150, len(df_preds)), random_state=42)
        .rename(columns={"Actual_Price_Lakhs": "Price"})
        .to_dict(orient="records")
    )
    avg_price_by_city = (
        df_preds.groupby("City")
        .agg(AveragePrice=("Actual_Price_Lakhs", "mean"), Count=("Actual_Price_Lakhs", "count"))
        .reset_index()
        .sort_values(by="Count", ascending=False)
        .head(12)
        .round({"AveragePrice": 2})
        .to_dict(orient="records")
    )
    transmission_dist = (
        df_preds.groupby("Transmission_Type")
        .agg(Count=("Actual_Price_Lakhs", "count"), AveragePrice=("Actual_Price_Lakhs", "mean"))
        .reset_index()
        .round({"AveragePrice": 2})
        .to_dict(orient="records")
    )
    price_by_year = (
        df_preds.groupby("Year")
        .agg(AveragePrice=("Actual_Price_Lakhs", "mean"), Count=("Actual_Price_Lakhs", "count"))
        .reset_index()
        .sort_values(by="Year")
        .round({"AveragePrice": 2})
        .to_dict(orient="records")
    )

    DASHBOARD_DATA = {
        "avg_price_by_brand": avg_price_by_brand,
        "fuel_type_dist": fuel_type_dist,
        "scatter_data": scatter_data,
        "avg_price_by_city": avg_price_by_city,
        "transmission_dist": transmission_dist,
        "price_by_year": price_by_year,
        "total_records": int(len(df_preds)),
    }
except Exception as e:
    print(f"Error loading predictions data: {e}")


class CarFeatures(BaseModel):
    Year: int
    Car_Model: str
    Car_Variant: str
    KM_Driven: int
    Fuel_Type: str
    Transmission_Type: str
    Owner_Count: int
    City: str
    asking_price_lakhs: Optional[float] = None


class DepreciationRequest(CarFeatures):
    annual_km: int = Field(default=10000, ge=0, le=100000)
    increment_owner_at_year: Optional[int] = Field(default=None, ge=1, le=5)


class CompareRequest(BaseModel):
    cars: List[CarFeatures] = Field(..., min_length=1, max_length=3)
    annual_km: int = Field(default=10000, ge=0, le=100000)


class RecommendRequest(BaseModel):
    min_price_lakhs: float = Field(default=0.0, ge=0.0)
    max_price_lakhs: float = Field(default=20.0, gt=0.0)
    fuel_type: Optional[str] = None
    transmission_type: Optional[str] = None
    city: Optional[str] = None
    min_year: Optional[int] = None
    max_km: Optional[int] = None
    limit: int = Field(default=12, ge=1, le=50)


class BatchPredictRequest(BaseModel):
    csv_text: str


MODEL_INPUT_COLS = [
    "Year",
    "Car_Model",
    "Car_Variant",
    "KM_Driven",
    "Fuel_Type",
    "Transmission_Type",
    "Owner_Count",
    "City",
]


def _predict_with_interval(input_df: pd.DataFrame) -> List[Dict[str, float]]:
    """Run prediction and compute tree-level confidence intervals from RandomForest estimators."""
    processed = preprocessor.transform(input_df[MODEL_INPUT_COLS])
    mean_preds = model.predict(processed)

    if hasattr(model, "estimators_") and len(model.estimators_) > 0:
        tree_preds = np.array([est.predict(processed) for est in model.estimators_])
        low_preds = np.percentile(tree_preds, 15, axis=0)
        high_preds = np.percentile(tree_preds, 85, axis=0)
        std_preds = np.std(tree_preds, axis=0)
    else:
        low_preds = mean_preds * 0.9
        high_preds = mean_preds * 1.1
        std_preds = mean_preds * 0.08

    results = []
    for idx in range(len(mean_preds)):
        pred = max(0.2, float(mean_preds[idx]))
        low = max(0.1, float(low_preds[idx]))
        high = max(low, float(high_preds[idx]))
        results.append(
            {
                "predicted_price_lakhs": round(pred, 2),
                "predicted_price_inr": int(round(pred * 100000)),
                "range_low_lakhs": round(low, 2),
                "range_high_lakhs": round(high, 2),
                "confidence_std_lakhs": round(float(std_preds[idx]), 2),
            }
        )
    return results


def _evaluate_deal(predicted_lakhs: float, asking_lakhs: float) -> Dict[str, Any]:
    """Compare an asking price against the predicted market value."""
    diff_lakhs = round(asking_lakhs - predicted_lakhs, 2)
    diff_percent = round((diff_lakhs / predicted_lakhs) * 100, 1) if predicted_lakhs > 0 else 0.0

    if diff_percent <= -8.0:
        verdict = "Great Deal"
    elif diff_percent <= 8.0:
        verdict = "Fair Price"
    elif diff_percent <= 20.0:
        verdict = "Slightly High"
    else:
        verdict = "Overpriced"

    return {
        "asking_price_lakhs": round(asking_lakhs, 2),
        "diff_lakhs": diff_lakhs,
        "diff_percent": diff_percent,
        "verdict": verdict,
    }


def _find_comparables(car: CarFeatures, limit: int = 5) -> List[Dict[str, Any]]:
    """Find closest matching vehicles from the market dataset."""
    if df_preds.empty:
        return []

    same_model = df_preds[df_preds["Car_Model"] == car.Car_Model].copy()
    if same_model.empty:
        brand = car.Car_Model.split(" ")[0]
        same_model = df_preds[df_preds["Brand"] == brand].copy()
    if same_model.empty:
        return []

    same_model["score"] = (
        (same_model["Year"] - car.Year).abs() * 10000
        + (same_model["KM_Driven"] - car.KM_Driven).abs() * 0.1
        + (same_model["Fuel_Type"] != car.Fuel_Type).astype(int) * 20000
    )
    top = same_model.sort_values("score").head(limit)
    cols = [
        "Year",
        "Car_Model",
        "Car_Variant",
        "KM_Driven",
        "Fuel_Type",
        "Transmission_Type",
        "Owner_Count",
        "City",
        "Actual_Price_Lakhs",
        "Predicted_Price_Lakhs",
    ]
    return top[cols].round({"Actual_Price_Lakhs": 2, "Predicted_Price_Lakhs": 2}).to_dict(orient="records")


def _compute_what_if(car: CarFeatures) -> Dict[str, Any]:
    """Simulate price sensitivity across cities, transmission, and mileage."""
    base_dict = car.model_dump(exclude={"asking_price_lakhs"})

    # City sensitivity
    major_cities = ["Mumbai", "New Delhi", "Bengaluru", "Pune", "Hyderabad"]
    if car.City not in major_cities:
        major_cities = [car.City] + major_cities[:4]
    city_rows = [{**base_dict, "City": c} for c in major_cities]
    city_preds = _predict_with_interval(pd.DataFrame(city_rows))
    city_comparison = [
        {"city": c, "predicted_price_lakhs": p["predicted_price_lakhs"]}
        for c, p in zip(major_cities, city_preds)
    ]

    # Transmission sensitivity
    trans_rows = [
        {**base_dict, "Transmission_Type": "Manual"},
        {**base_dict, "Transmission_Type": "Automatic"},
    ]
    trans_preds = _predict_with_interval(pd.DataFrame(trans_rows))
    transmission_comparison = [
        {"transmission": "Manual", "predicted_price_lakhs": trans_preds[0]["predicted_price_lakhs"]},
        {"transmission": "Automatic", "predicted_price_lakhs": trans_preds[1]["predicted_price_lakhs"]},
    ]

    # Mileage sensitivity (-20k, current, +20k)
    km_values = [max(0, car.KM_Driven - 20000), car.KM_Driven, car.KM_Driven + 20000]
    km_rows = [{**base_dict, "KM_Driven": km} for km in km_values]
    km_preds = _predict_with_interval(pd.DataFrame(km_rows))
    km_comparison = [
        {"km_driven": km, "predicted_price_lakhs": p["predicted_price_lakhs"]}
        for km, p in zip(km_values, km_preds)
    ]

    return {
        "cities": city_comparison,
        "transmissions": transmission_comparison,
        "mileage": km_comparison,
    }


@app.get("/")
def read_root():
    return {"message": "Used Car Price Predictor API is running"}


@app.get("/health")
def read_health():
    return {
        "status": "healthy" if MODEL_LOADED else "unhealthy",
        "model_loaded": MODEL_LOADED,
    }


@app.get("/filters")
def get_filters():
    return filters_data


@app.get("/metadata")
def get_metadata():
    return METADATA


@app.get("/dashboard-data")
def get_dashboard_data():
    return DASHBOARD_DATA


@app.get("/model-insights")
def get_model_insights():
    """Return feature importances, hyperparameter tuning benchmarks, and actual-vs-predicted samples."""
    feature_importance: List[Dict[str, Any]] = []
    tuning_results: List[Dict[str, Any]] = []
    actual_vs_predicted: List[Dict[str, Any]] = []
    metrics: Dict[str, Any] = {}

    if os.path.exists(FEATURE_IMPORTANCE_CSV):
        try:
            fi_df = pd.read_csv(FEATURE_IMPORTANCE_CSV).head(12)
            feature_importance = fi_df.to_dict(orient="records")
        except Exception as e:
            print(f"Error reading feature importance: {e}")

    if os.path.exists(TUNING_RESULTS_CSV):
        try:
            tr_df = pd.read_csv(TUNING_RESULTS_CSV)
            tuning_results = tr_df.to_dict(orient="records")
        except Exception as e:
            print(f"Error reading tuning results: {e}")

    if not df_preds.empty:
        sample_df = df_preds.sample(n=min(150, len(df_preds)), random_state=7)
        actual_vs_predicted = (
            sample_df[["Actual_Price_Lakhs", "Predicted_Price_Lakhs", "Car_Model", "Year"]]
            .round({"Actual_Price_Lakhs": 2, "Predicted_Price_Lakhs": 2})
            .to_dict(orient="records")
        )
        y_true = df_preds["Actual_Price_Lakhs"].values
        y_pred = df_preds["Predicted_Price_Lakhs"].values
        mae = float(np.mean(np.abs(y_true - y_pred)))
        rmse = float(np.sqrt(np.mean((y_true - y_pred) ** 2)))
        ss_res = float(np.sum((y_true - y_pred) ** 2))
        ss_tot = float(np.sum((y_true - np.mean(y_true)) ** 2))
        r2 = 1.0 - (ss_res / ss_tot) if ss_tot > 0 else 0.0
        metrics = {
            "mae": round(mae, 4),
            "rmse": round(rmse, 4),
            "r2": round(r2, 4),
            "total_test_samples": int(len(df_preds)),
        }

    return {
        "feature_importance": feature_importance,
        "tuning_results": tuning_results,
        "actual_vs_predicted": actual_vs_predicted,
        "metrics": metrics,
    }


@app.post("/predict")
def predict_price(car: CarFeatures):
    if not MODEL_LOADED:
        raise HTTPException(status_code=503, detail="Model is not loaded")

    if car.KM_Driven < 0:
        raise HTTPException(status_code=400, detail="KM_Driven must be >= 0")

    if car.Owner_Count < 0:
        raise HTTPException(status_code=400, detail="Owner_Count must be >= 0")

    input_df = pd.DataFrame([car.model_dump(exclude={"asking_price_lakhs"})])

    try:
        pred_info = _predict_with_interval(input_df)[0]
        response: Dict[str, Any] = {
            **pred_info,
            "currency": "INR",
            "comparables": _find_comparables(car),
            "what_if": _compute_what_if(car),
        }
        if car.asking_price_lakhs is not None and car.asking_price_lakhs > 0:
            response["deal_evaluation"] = _evaluate_deal(
                pred_info["predicted_price_lakhs"], car.asking_price_lakhs
            )
        return response
    except Exception as e:
        print(f"Prediction error: {e}")
        raise HTTPException(status_code=500, detail="Error during prediction")


@app.post("/predict-depreciation")
def predict_depreciation(car: DepreciationRequest):
    if not MODEL_LOADED:
        raise HTTPException(status_code=503, detail="Model is not loaded")

    try:
        df_list = []
        base_year = car.Year
        base_km = car.KM_Driven
        base_owners = car.Owner_Count

        for i in range(6):
            future_car = car.model_dump(
                exclude={"asking_price_lakhs", "annual_km", "increment_owner_at_year"}
            )
            future_car["Year"] = base_year - i
            future_car["KM_Driven"] = base_km + (i * car.annual_km)
            if car.increment_owner_at_year is not None and i >= car.increment_owner_at_year:
                future_car["Owner_Count"] = base_owners + 1
            df_list.append(future_car)

        input_df = pd.DataFrame(df_list)
        preds = _predict_with_interval(input_df)

        results = []
        for i, pred_info in enumerate(preds):
            results.append(
                {
                    "year_offset": i,
                    "simulated_mfg_year": base_year - i,
                    "simulated_km": base_km + (i * car.annual_km),
                    "predicted_price_lakhs": pred_info["predicted_price_lakhs"],
                    "range_low_lakhs": pred_info["range_low_lakhs"],
                    "range_high_lakhs": pred_info["range_high_lakhs"],
                }
            )

        return {"depreciation_curve": results}
    except Exception as e:
        print(f"Depreciation prediction error: {e}")
        raise HTTPException(status_code=500, detail="Error during depreciation prediction")


@app.post("/compare")
def compare_cars(req: CompareRequest):
    """Predict current valuation and 5-year depreciation curves for up to 3 cars."""
    if not MODEL_LOADED:
        raise HTTPException(status_code=503, detail="Model is not loaded")

    comparisons = []
    for idx, car in enumerate(req.cars):
        if car.KM_Driven < 0 or car.Owner_Count < 0:
            raise HTTPException(status_code=400, detail="KM_Driven and Owner_Count must be >= 0")

        base_df = pd.DataFrame([car.model_dump(exclude={"asking_price_lakhs"})])
        current_pred = _predict_with_interval(base_df)[0]

        dep_rows = []
        for i in range(6):
            row = car.model_dump(exclude={"asking_price_lakhs"})
            row["Year"] = car.Year - i
            row["KM_Driven"] = car.KM_Driven + (i * req.annual_km)
            dep_rows.append(row)
        dep_preds = _predict_with_interval(pd.DataFrame(dep_rows))

        comparisons.append(
            {
                "index": idx,
                "label": f"{car.Year} {car.Car_Model} ({car.Car_Variant})",
                "car": car.model_dump(),
                "prediction": current_pred,
                "depreciation_curve": [
                    {
                        "year_offset": i,
                        "predicted_price_lakhs": p["predicted_price_lakhs"],
                    }
                    for i, p in enumerate(dep_preds)
                ],
            }
        )

    return {"comparisons": comparisons}


@app.post("/recommend")
def recommend_cars(req: RecommendRequest):
    """Find matching used cars within a target budget from market data."""
    if df_preds.empty:
        return {"recommendations": [], "total_matches": 0}

    filtered = df_preds[
        (df_preds["Actual_Price_Lakhs"] >= req.min_price_lakhs)
        & (df_preds["Actual_Price_Lakhs"] <= req.max_price_lakhs)
    ].copy()

    if req.fuel_type:
        filtered = filtered[filtered["Fuel_Type"].str.lower() == req.fuel_type.lower()]
    if req.transmission_type:
        filtered = filtered[filtered["Transmission_Type"].str.lower() == req.transmission_type.lower()]
    if req.city:
        filtered = filtered[filtered["City"].str.lower() == req.city.lower()]
    if req.min_year:
        filtered = filtered[filtered["Year"] >= req.min_year]
    if req.max_km is not None:
        filtered = filtered[filtered["KM_Driven"] <= req.max_km]

    total_matches = int(len(filtered))
    # Prefer newer cars with lower mileage and fair/good value
    filtered = filtered.sort_values(by=["Year", "KM_Driven"], ascending=[False, True]).head(req.limit)
    cols = [
        "Year",
        "Brand",
        "Car_Model",
        "Car_Variant",
        "KM_Driven",
        "Fuel_Type",
        "Transmission_Type",
        "Owner_Count",
        "City",
        "Actual_Price_Lakhs",
        "Predicted_Price_Lakhs",
    ]
    return {
        "total_matches": total_matches,
        "recommendations": filtered[cols]
        .round({"Actual_Price_Lakhs": 2, "Predicted_Price_Lakhs": 2})
        .to_dict(orient="records"),
    }


@app.post("/predict-batch")
def predict_batch(req: BatchPredictRequest):
    """Run batch predictions on CSV text containing vehicle feature columns."""
    if not MODEL_LOADED:
        raise HTTPException(status_code=503, detail="Model is not loaded")

    try:
        batch_df = pd.read_csv(io.StringIO(req.csv_text.strip()))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid CSV format: {e}")

    missing_cols = [c for c in MODEL_INPUT_COLS if c not in batch_df.columns]
    if missing_cols:
        raise HTTPException(
            status_code=400,
            detail=f"Missing required columns: {', '.join(missing_cols)}",
        )

    if len(batch_df) == 0:
        raise HTTPException(status_code=400, detail="CSV contains no data rows")
    if len(batch_df) > 500:
        raise HTTPException(status_code=400, detail="Batch limit is 500 rows per request")

    try:
        preds = _predict_with_interval(batch_df)
        out_df = batch_df.copy()
        out_df["Predicted_Price_Lakhs"] = [p["predicted_price_lakhs"] for p in preds]
        out_df["Predicted_Price_INR"] = [p["predicted_price_inr"] for p in preds]
        out_df["Range_Low_Lakhs"] = [p["range_low_lakhs"] for p in preds]
        out_df["Range_High_Lakhs"] = [p["range_high_lakhs"] for p in preds]
        return {
            "count": len(out_df),
            "results": out_df.to_dict(orient="records"),
        }
    except Exception as e:
        print(f"Batch prediction error: {e}")
        raise HTTPException(status_code=500, detail="Error during batch prediction")
