from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class WorkLogCreate(BaseModel):
    task_id: int | None = None
    work_date: date
    duration_minutes: int = Field(gt=0, le=1440)
    summary: str = Field(min_length=1, max_length=2000)

    @field_validator("summary")
    @classmethod
    def summary_must_not_be_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Summary must contain at least one non-space character")
        return value


class WorkLogUpdate(BaseModel):
    task_id: int | None = None
    work_date: date | None = None
    duration_minutes: int | None = Field(default=None, gt=0, le=1440)
    summary: str | None = Field(default=None, min_length=1, max_length=2000)

    @field_validator("summary")
    @classmethod
    def summary_must_not_be_blank(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Summary must contain at least one non-space character")
        return value

    @model_validator(mode="after")
    def required_fields_cannot_be_cleared(self):
        for field in ("work_date", "duration_minutes", "summary"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class WorkLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    task_id: int | None
    work_date: date
    duration_minutes: int
    summary: str
    created_at: datetime
