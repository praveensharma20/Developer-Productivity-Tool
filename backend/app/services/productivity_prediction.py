from functools import lru_cache
from pathlib import Path

import joblib
import pandas as pd

from app.schemas.productivity_prediction import ProductivityScoreRequest


MODEL_PATH = (
    Path(__file__).resolve().parents[3]
    / "ml-service"
    / "trained_models"
    / "productivity_score_model.joblib"
)


@lru_cache(maxsize=1)
def _load_model_bundle() -> dict:
    return joblib.load(MODEL_PATH)


def _illustrative_demo_score(payload: ProductivityScoreRequest) -> float:
    """Return a transparent rules-based demo score when no trained model exists."""
    hours_fit = max(0.0, 20.0 - abs(payload.Work_Hours_Per_Day - 8.0) * 3.0)
    meeting_focus = max(0.0, 15.0 - payload.Meetings_Per_Day * 3.0)
    experience = min(payload.Experience_Years, 20.0) * 0.5
    connectivity = min(payload.Internet_Speed_Mbps / 100.0, 1.0) * 5.0
    return round(min(100.0, 50.0 + hours_fit + meeting_focus + experience + connectivity), 2)


def predict_productivity_score(
    payload: ProductivityScoreRequest,
) -> tuple[float, str]:
    if not MODEL_PATH.is_file():
        return (
            _illustrative_demo_score(payload),
            "Illustrative demo score calculated with simple rules from work hours, meetings, experience, and internet speed. It is not a trained model prediction or a measure of developer performance.",
        )

    bundle = _load_model_bundle()
    row = pd.DataFrame([payload.model_dump()])
    predicted = float(bundle["pipeline"].predict(row)[0])
    predicted = min(max(predicted, bundle["score_min"]), bundle["score_max"])
    metrics = bundle.get("metrics", {})
    mae = metrics.get("mae")
    r2 = metrics.get("r2")
    evaluation = (
        f" Held-out evaluation: MAE {mae:.2f} points; R² {r2:.2f}."
        if isinstance(mae, (int, float)) and isinstance(r2, (int, float))
        else ""
    )
    return (
        round(predicted, 2),
        "Experimental demo estimate from a trained model; it is not a measure of developer performance."
        + evaluation,
    )
