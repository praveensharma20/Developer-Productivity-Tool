from collections import Counter

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models.project import Project
from app.models.team import Team
from app.models.user import User
from app.schemas.admin import (
    AdminUserRead,
    AdminUsersSummary,
    ProjectTeamUpdate,
    TeamCreate,
    TeamLeaderUpdate,
    TeamRead,
    UserRoleUpdate,
    UserTeamUpdate,
)


router = APIRouter(prefix="/api/admin", tags=["admin"])


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Administrator access is required")
    return current_user


@router.get("/users", response_model=AdminUsersSummary)
def list_users(db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    users = db.scalars(select(User).order_by(User.id)).all()
    counts = Counter(user.role for user in users)
    return AdminUsersSummary(
        total_users=len(users),
        role_counts={
            "admin": counts.get("admin", 0),
            "team_leader": counts.get("team_leader", 0),
            "developer": counts.get("developer", 0),
        },
        users=users,
    )


@router.patch("/users/{user_id}/role", response_model=AdminUserRead)
def update_user_role(
    user_id: int,
    payload: UserRoleUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="You cannot change your own role")
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if user.role == "admin":
        raise HTTPException(status_code=400, detail="Admin roles cannot be changed here")
    user.role = payload.role
    if payload.role == "developer":
        user.team_id = None
        team = db.scalar(select(Team).where(Team.leader_id == user.id))
        if team:
            team.leader_id = None
    db.commit()
    db.refresh(user)
    return user


@router.get("/teams", response_model=list[TeamRead])
def list_teams(db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    result = []
    for team in db.scalars(select(Team).order_by(Team.name)):
        leader = db.get(User, team.leader_id) if team.leader_id else None
        member_count = db.scalar(
            select(func.count(User.id)).where(User.team_id == team.id)
        ) or 0
        result.append(
            TeamRead(
                id=team.id,
                name=team.name,
                leader_id=team.leader_id,
                leader_name=leader.full_name if leader else None,
                member_count=member_count,
            )
        )
    return result


@router.post("/teams", response_model=TeamRead, status_code=status.HTTP_201_CREATED)
def create_team(
    payload: TeamCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Team name cannot be blank")
    team = Team(name=name)
    db.add(team)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="A team with that name already exists")
    db.refresh(team)
    return TeamRead(
        id=team.id, name=team.name, leader_id=None, leader_name=None, member_count=0
    )


@router.patch("/teams/{team_id}/leader", response_model=TeamRead)
def assign_team_leader(
    team_id: int,
    payload: TeamLeaderUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    team = db.get(Team, team_id)
    if team is None:
        raise HTTPException(status_code=404, detail="Team not found")
    leader = db.get(User, payload.leader_id) if payload.leader_id is not None else None
    if payload.leader_id is not None and (leader is None or leader.role != "team_leader"):
        raise HTTPException(status_code=422, detail="Select an existing Team Leader")
    if leader and db.scalar(
        select(Team.id).where(Team.leader_id == leader.id, Team.id != team.id)
    ):
        raise HTTPException(status_code=409, detail="This Team Leader already leads a team")
    team.leader_id = payload.leader_id
    db.commit()
    db.refresh(team)
    member_count = db.scalar(
        select(func.count(User.id)).where(User.team_id == team.id)
    ) or 0
    return TeamRead(
        id=team.id,
        name=team.name,
        leader_id=team.leader_id,
        leader_name=leader.full_name if leader else None,
        member_count=member_count,
    )


@router.patch("/users/{user_id}/team", response_model=AdminUserRead)
def assign_developer_to_team(
    user_id: int,
    payload: UserTeamUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if user.role != "developer":
        raise HTTPException(status_code=422, detail="Only Developers can be team members")
    if payload.team_id is not None and db.get(Team, payload.team_id) is None:
        raise HTTPException(status_code=404, detail="Team not found")
    user.team_id = payload.team_id
    db.commit()
    db.refresh(user)
    return user


@router.patch("/projects/{project_id}/team", response_model=dict)
def assign_project_to_team(
    project_id: int,
    payload: ProjectTeamUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    if payload.team_id is not None and db.get(Team, payload.team_id) is None:
        raise HTTPException(status_code=404, detail="Team not found")
    project.team_id = payload.team_id
    db.commit()
    return {"project_id": project.id, "team_id": project.team_id}
