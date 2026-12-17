from pydantic import BaseModel, Field


class ProductivityScoreRequest(BaseModel):
    """Work-pattern inputs accepted by the productivity-score demo model."""

    Job_Role: str = Field(min_length=2, max_length=100)
    Experience_Years: float = Field(ge=0, le=60)
    Company_Size: str = Field(min_length=1, max_length=50)
    Work_Hours_Per_Day: float = Field(gt=0, le=24)
    Meetings_Per_Day: float = Field(ge=0, le=24)
    Internet_Speed_Mbps: float = Field(ge=0, le=100_000)
    Work_Environment: str = Field(min_length=1, max_length=50)


class ProductivityScoreResponse(BaseModel):
    predicted_productivity_score: float
    target: str = "Productivity_Score"
    note: str = (
        "Demo estimate based on a public Kaggle dataset; not a judgment of an individual developer."
    )
