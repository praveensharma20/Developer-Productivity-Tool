from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ProjectCommentCreate(BaseModel):
    body: str = Field(min_length=1, max_length=5000)


class ProjectCommentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    author_id: int
    author_name: str
    body: str
    created_at: datetime


class ProjectAttachmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    uploader_id: int
    uploader_name: str
    filename: str
    content_type: str
    size_bytes: int
    created_at: datetime
