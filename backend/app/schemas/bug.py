from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


BugSeverity = Literal["low", "medium", "high", "critical"]
BugStatus = Literal["open", "in_progress", "resolved", "closed"]


class BugCreate(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    description: str = Field(min_length=1, max_length=10000)
    severity: BugSeverity = "medium"
    project_id: int | None = None
    assignee_id: int | None = None

    @field_validator("title", "description")
    @classmethod
    def text_must_not_be_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank")
        return value


class BugUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    description: str | None = Field(default=None, min_length=1, max_length=10000)
    severity: BugSeverity | None = None
    status: BugStatus | None = None
    project_id: int | None = None
    assignee_id: int | None = None

    @field_validator("title", "description")
    @classmethod
    def text_must_not_be_blank(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank")
        return value

    @model_validator(mode="after")
    def required_fields_cannot_be_cleared(self):
        for field in ("title", "description", "severity", "status"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class BugRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    severity: BugSeverity
    status: BugStatus
    project_id: int | None
    reporter_id: int
    assignee_id: int | None
    created_at: datetime
    updated_at: datetime


class BugAssigneeRead(BaseModel):
    id: int
    full_name: str
