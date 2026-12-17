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
    if not MODEL_PATH.is_file():
        raise FileNotFoundError(
            "The productivity model is not available on this server. Train or provide the model artifact first."
        )
    return joblib.load(MODEL_PATH)


def predict_productivity_score(payload: ProductivityScoreRequest) -> float:
    bundle = _load_model_bundle()
    row = pd.DataFrame([payload.model_dump()])
    predicted = float(bundle["pipeline"].predict(row)[0])
    predicted = min(max(predicted, bundle["score_min"]), bundle["score_max"])
    return round(predicted, 2)
