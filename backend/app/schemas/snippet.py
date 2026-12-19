from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class SnippetCreate(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    language: str = Field(min_length=1, max_length=40)
    description: str = Field(default="", max_length=500)
    code: str = Field(min_length=1, max_length=50000)

    @field_validator("title", "language", "description")
    @classmethod
    def trim_text(cls, value: str) -> str:
        return value.strip() if value != "" else value

    @field_validator("title", "language", "code")
    @classmethod
    def required_text_must_not_be_blank(cls, value: str) -> str:
        if not value:
            raise ValueError("This field cannot be blank")
        return value

    @field_validator("code")
    @classmethod
    def code_must_not_be_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Code cannot be blank")
        return value


class SnippetUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    language: str | None = Field(default=None, min_length=1, max_length=40)
    description: str | None = Field(default=None, max_length=500)
    code: str | None = Field(default=None, min_length=1, max_length=50000)

    @field_validator("title", "language", "description")
    @classmethod
    def trim_text(cls, value: str | None) -> str | None:
        return value.strip() if value is not None else None

    @field_validator("title", "language", "code")
    @classmethod
    def required_text_must_not_be_blank(cls, value: str | None) -> str | None:
        if value is not None and not value:
            raise ValueError("This field cannot be blank")
        return value

    @field_validator("code")
    @classmethod
    def code_must_not_be_blank(cls, value: str | None) -> str | None:
        if value is not None and not value.strip():
            raise ValueError("Code cannot be blank")
        return value


class SnippetRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: str
    language: str
    description: str
    code: str
    created_at: datetime
    updated_at: datetime
