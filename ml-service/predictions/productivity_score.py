"""Load the trained demo model and predict a productivity score."""

from pathlib import Path

import joblib
import pandas as pd


DEFAULT_MODEL = (
    Path(__file__).resolve().parents[1]
    / "trained_models"
    / "productivity_score_model.joblib"
)


def predict_productivity_score(
    values: dict[str, object], model_path: Path = DEFAULT_MODEL
) -> float:
    if not model_path.is_file():
        raise FileNotFoundError(
            f"Trained model not found: {model_path}. Train it first."
        )

    bundle = joblib.load(model_path)
    features = bundle["features"]
    missing = [feature for feature in features if feature not in values]
    if missing:
        raise ValueError("Missing prediction fields: " + ", ".join(missing))

    row = pd.DataFrame([{feature: values[feature] for feature in features}])
    predicted = float(bundle["pipeline"].predict(row)[0])
    predicted = min(max(predicted, bundle["score_min"]), bundle["score_max"])
    return round(predicted, 2)
