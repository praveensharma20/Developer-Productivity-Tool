from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.schemas.project import ProjectRead
from app.schemas.task import TaskRead


class UserRoleUpdate(BaseModel):
    role: Literal["developer", "team_leader"]


class AdminUserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
    role: str
    is_active: bool
    team_id: int | None
    login_count: int
    last_login_at: datetime | None


class AdminUsersSummary(BaseModel):
    total_users: int
    role_counts: dict[str, int]
    users: list[AdminUserRead]


class TeamCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class TeamLeaderUpdate(BaseModel):
    leader_id: int | None


class UserTeamUpdate(BaseModel):
    team_id: int | None


class ProjectTeamUpdate(BaseModel):
    team_id: int | None


class ProjectOwnerUpdate(BaseModel):
    owner_id: int | None


class TeamRead(BaseModel):
    id: int
    name: str
    leader_id: int | None
    leader_name: str | None
    member_count: int


class TeamMemberRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
    role: str
    is_active: bool
    login_count: int
    last_login_at: datetime | None


class TeamOverview(BaseModel):
    team_id: int
    team_name: str
    members: list[TeamMemberRead]
    projects: list[ProjectRead]
    tasks: list[TaskRead]


class TaskAssigneeUpdate(BaseModel):
    assignee_id: int | None
