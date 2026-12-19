from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models.bug import Bug
from app.models.project import Project
from app.models.team import Team
from app.models.user import User
from app.schemas.bug import BugAssigneeRead, BugCreate, BugRead, BugUpdate


router = APIRouter(prefix="/api/bugs", tags=["bug tracker"])


def validate_references(db: Session, project_id: int | None, assignee_id: int | None):
    project = None
    if project_id is not None and db.get(Project, project_id) is None:
        raise HTTPException(status_code=404, detail="Project not found")
    if project_id is not None:
        project = db.get(Project, project_id)
    if assignee_id is not None:
        assignee = db.get(User, assignee_id)
        if assignee is None or not assignee.is_active or assignee.role != "developer":
            raise HTTPException(status_code=422, detail="Assignee must be an active developer")
        if project is not None and project.team_id is not None and assignee.team_id != project.team_id:
            raise HTTPException(status_code=422, detail="Assignee must belong to the project's team")


def can_manage_bug(db: Session, bug: Bug, user: User) -> bool:
    if user.role == "admin" or user.id in (bug.reporter_id, bug.assignee_id):
        return True
    if user.role == "team_leader" and bug.project_id is not None:
        project = db.get(Project, bug.project_id)
        team = db.scalar(select(Team).where(Team.leader_id == user.id))
        return project is not None and team is not None and project.team_id == team.id
    return False


@router.post("", response_model=BugRead, status_code=status.HTTP_201_CREATED)
def create_bug(
    payload: BugCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    validate_references(db, payload.project_id, payload.assignee_id)
    bug = Bug(reporter_id=current_user.id, **payload.model_dump())
    db.add(bug)
    db.commit()
    db.refresh(bug)
    return bug


@router.get("", response_model=list[BugRead])
def list_bugs(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    return db.scalars(select(Bug).order_by(Bug.updated_at.desc(), Bug.id.desc())).all()


@router.get("/assignees", response_model=list[BugAssigneeRead])
def list_assignees(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    rows = db.execute(
        select(User.id, User.full_name)
        .where(User.is_active.is_(True), User.role == "developer")
        .order_by(User.full_name)
    ).all()
    return [{"id": user_id, "full_name": full_name} for user_id, full_name in rows]


@router.patch("/{bug_id}", response_model=BugRead)
def update_bug(
    bug_id: int,
    payload: BugUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    bug = db.get(Bug, bug_id)
    if bug is None:
        raise HTTPException(status_code=404, detail="Bug report not found")
    if not can_manage_bug(db, bug, current_user):
        raise HTTPException(status_code=403, detail="You cannot update this bug report")
    changes = payload.model_dump(exclude_unset=True)
    project_id = changes.get("project_id", bug.project_id)
    assignee_id = changes.get("assignee_id", bug.assignee_id)
    validate_references(db, project_id, assignee_id)
    if current_user.role == "team_leader" and project_id is not None:
        project = db.get(Project, project_id)
        team = db.scalar(select(Team).where(Team.leader_id == current_user.id))
        if team is None or project is None or project.team_id != team.id:
            raise HTTPException(status_code=403, detail="You can only move reports to projects in your team")
    for field, value in changes.items():
        setattr(bug, field, value)
    db.commit()
    db.refresh(bug)
    return bug


@router.delete("/{bug_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_bug(
    bug_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    bug = db.get(Bug, bug_id)
    if bug is None:
        raise HTTPException(status_code=404, detail="Bug report not found")
    if not can_manage_bug(db, bug, current_user):
        raise HTTPException(status_code=403, detail="You cannot delete this bug report")
    db.delete(bug)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
