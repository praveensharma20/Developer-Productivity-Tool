from fastapi import APIRouter, Depends, HTTPException, status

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
    try:
        score = predict_productivity_score(payload)
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    return ProductivityScoreResponse(predicted_productivity_score=score)
