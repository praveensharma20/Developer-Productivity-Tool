from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models.project import Project
from app.models.task import Task
from app.models.team import Team
from app.models.user import User
from app.schemas.admin import ProjectOwnerUpdate, TaskAssigneeUpdate, TeamMemberRead, TeamOverview
from app.services.notifications import create_notification


router = APIRouter(prefix="/api/team", tags=["team leader"])


def require_team_leader(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "team_leader":
        raise HTTPException(status_code=403, detail="Team Leader access is required")
    return current_user


def get_led_team(db: Session, leader: User) -> Team:
    team = db.scalar(select(Team).where(Team.leader_id == leader.id))
    if team is None:
        raise HTTPException(status_code=404, detail="No team has been assigned to you")
    return team


@router.get("/overview", response_model=TeamOverview)
def get_team_overview(
    db: Session = Depends(get_db),
    leader: User = Depends(require_team_leader),
):
    team = get_led_team(db, leader)
    members = db.scalars(
        select(User).where(User.team_id == team.id).order_by(User.full_name)
    ).all()
    projects = db.scalars(
        select(Project).where(Project.team_id == team.id).order_by(Project.name)
    ).all()
    project_ids = [project.id for project in projects]
    tasks = (
        db.scalars(
            select(Task).where(Task.project_id.in_(project_ids)).order_by(Task.created_at.desc())
        ).all()
        if project_ids
        else []
    )
    return TeamOverview(
        team_id=team.id,
        team_name=team.name,
        members=[TeamMemberRead.model_validate(member) for member in members],
        projects=projects,
        tasks=tasks,
    )


@router.patch("/projects/{project_id}/owner", response_model=dict)
def assign_project_owner(
    project_id: int,
    payload: ProjectOwnerUpdate,
    db: Session = Depends(get_db),
    leader: User = Depends(require_team_leader),
):
    team = get_led_team(db, leader)
    project = db.get(Project, project_id)
    if project is None or project.team_id != team.id:
        raise HTTPException(status_code=404, detail="Project not found in your team")
    owner = db.get(User, payload.owner_id) if payload.owner_id is not None else None
    if payload.owner_id is not None and (
        owner is None or owner.role != "developer" or owner.team_id != team.id
    ):
        raise HTTPException(status_code=422, detail="Select a Developer from your team")
    project.owner_id = payload.owner_id
    db.commit()
    return {"project_id": project.id, "owner_id": project.owner_id}


@router.patch("/tasks/{task_id}/assignee", response_model=dict)
def assign_task(
    task_id: int,
    payload: TaskAssigneeUpdate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    leader: User = Depends(require_team_leader),
):
    team = get_led_team(db, leader)
    task = db.get(Task, task_id)
    project = db.get(Project, task.project_id) if task else None
    if task is None or project is None or project.team_id != team.id:
        raise HTTPException(status_code=404, detail="Task not found in your team")
    assignee = db.get(User, payload.assignee_id) if payload.assignee_id is not None else None
    if payload.assignee_id is not None and (
        assignee is None or assignee.role != "developer" or assignee.team_id != team.id
    ):
        raise HTTPException(status_code=422, detail="Select a Developer from your team")
    previous_assignee_id = task.assignee_id
    task.assignee_id = payload.assignee_id
    db.commit()
    if task.assignee_id is not None and task.assignee_id != previous_assignee_id:
        create_notification(
            db,
            user_id=task.assignee_id,
            kind="assignment",
            title="You were assigned a task",
            message=f"{task.title} was assigned to you in {project.name}.",
            link="/tasks",
            background_tasks=background_tasks,
        )
    return {"task_id": task.id, "assignee_id": task.assignee_id}
