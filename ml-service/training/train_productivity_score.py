"""Train a demo model that estimates a productivity score from work patterns."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestRegressor


SERVICE_DIR = Path(__file__).resolve().parents[1]
DEFAULT_DATA = SERVICE_DIR / "datasets" / "work_productivity.csv"
DEFAULT_MODEL = SERVICE_DIR / "trained_models" / "productivity_score_model.joblib"
DEFAULT_METRICS = SERVICE_DIR / "evaluation" / "productivity_score_metrics.json"
TARGET = "Productivity_Score"

# These work-related fields are present in the selected Kaggle dataset. We
# intentionally leave out identifiers, demographics, and Burnout_Risk to avoid
# identity leakage, demographic profiling, and target leakage.
FEATURES = [
    "Job_Role",
    "Experience_Years",
    "Company_Size",
    "Work_Hours_Per_Day",
    "Meetings_Per_Day",
    "Internet_Speed_Mbps",
    "Work_Environment",
]


def make_pipeline(frame: pd.DataFrame) -> Pipeline:
    numeric_features = frame.select_dtypes(include="number").columns.tolist()
    categorical_features = [
        column for column in frame.columns if column not in numeric_features
    ]

    numeric_pipeline = Pipeline(
        steps=[("imputer", SimpleImputer(strategy="median"))]
    )
    categorical_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("one_hot", OneHotEncoder(handle_unknown="ignore")),
        ]
    )
    preprocessing = ColumnTransformer(
        transformers=[
            ("numeric", numeric_pipeline, numeric_features),
            ("categorical", categorical_pipeline, categorical_features),
        ]
    )

    return Pipeline(
        steps=[
            ("preprocessing", preprocessing),
            (
                "model",
                RandomForestRegressor(
                    n_estimators=200,
                    min_samples_leaf=2,
                    random_state=42,
                    n_jobs=-1,
                ),
            ),
        ]
    )


def train(data_path: Path, model_path: Path, metrics_path: Path) -> dict:
    if not data_path.is_file():
        raise FileNotFoundError(
            f"Dataset not found: {data_path}. Download the Kaggle CSV and save it there."
        )

    data = pd.read_csv(data_path)
    required = set(FEATURES + [TARGET])
    missing = sorted(required - set(data.columns))
    if missing:
        raise ValueError(
            "Dataset is missing required columns: " + ", ".join(missing)
        )

    # Keep developer-related roles so the demo is closer to this application.
    developer_rows = data["Job_Role"].astype(str).str.contains(
        r"software|developer", case=False, regex=True, na=False
    )
    data = data.loc[developer_rows, FEATURES + [TARGET]].copy()
    data[TARGET] = pd.to_numeric(data[TARGET], errors="coerce")
    data = data.dropna(subset=[TARGET])
    if len(data) < 20:
        raise ValueError(
            "Fewer than 20 usable developer records remain after filtering; "
            "check the Job_Role values and Productivity_Score column."
        )

    features = data[FEATURES]
    target = data[TARGET]
    x_train, x_test, y_train, y_test = train_test_split(
        features, target, test_size=0.2, random_state=42
    )

    pipeline = make_pipeline(x_train)
    pipeline.fit(x_train, y_train)
    predictions = pipeline.predict(x_test)
    metrics = {
        "target": TARGET,
        "records_used": int(len(data)),
        "training_records": int(len(x_train)),
        "test_records": int(len(x_test)),
        "mae": round(float(mean_absolute_error(y_test, predictions)), 4),
        "rmse": round(float(mean_squared_error(y_test, predictions) ** 0.5), 4),
        "r2": round(float(r2_score(y_test, predictions)), 4),
        "features": FEATURES,
        "note": "Demo estimate trained on a public Kaggle dataset; not a judgment of an individual developer.",
    }

    model_path.parent.mkdir(parents=True, exist_ok=True)
    metrics_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "pipeline": pipeline,
            "features": FEATURES,
            "target": TARGET,
            "score_min": float(target.min()),
            "score_max": float(target.max()),
            "metrics": metrics,
        },
        model_path,
        compress=3,
    )
    metrics_path.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA)
    parser.add_argument("--model", type=Path, default=DEFAULT_MODEL)
    parser.add_argument("--metrics", type=Path, default=DEFAULT_METRICS)
    args = parser.parse_args()

    metrics = train(args.data, args.model, args.metrics)
    print(json.dumps(metrics, indent=2))
    print(f"Saved model to {args.model}")
    print(f"Saved evaluation metrics to {args.metrics}")


if __name__ == "__main__":
    main()
