from fastapi import APIRouter, Depends

from app.authentication.dependencies import get_current_user
from app.models.user import User
from app.schemas.productivity_prediction import (
    ProductivityScoreRequest,
    ProductivityScoreResponse,
)
from app.services.productivity_prediction import predict_productivity_score


router = APIRouter(
    prefix="/api/ml/productivity-score",
    tags=["productivity prediction"],
)


@router.post(
    "/predict",
    response_model=ProductivityScoreResponse,
    summary="Estimate a productivity score from work-pattern inputs",
)
def predict_score(
    payload: ProductivityScoreRequest,
    _current_user: User = Depends(get_current_user),
):
    score, note = predict_productivity_score(payload)
    return ProductivityScoreResponse(predicted_productivity_score=score, note=note)
