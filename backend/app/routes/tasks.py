from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models.project import Project
from app.models.notification import Notification
from app.models.task import Task
from app.models.user import User
from app.schemas.task import TaskCreate, TaskPriority, TaskRead, TaskStatus, TaskUpdate
from app.services.notifications import create_notification


router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.post("", response_model=TaskRead, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    if db.get(Project, payload.project_id) is None:
        raise HTTPException(status_code=404, detail="Project not found")
    if payload.assignee_id is not None and db.get(User, payload.assignee_id) is None:
        raise HTTPException(status_code=404, detail="Assignee not found")

    task = Task(**payload.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)
    if task.assignee_id is not None:
        project = db.get(Project, task.project_id)
        create_notification(
            db,
            user_id=task.assignee_id,
            kind="assignment",
            title="You were assigned a task",
            message=f"{task.title} was assigned to you in {project.name}.",
            link="/tasks",
            background_tasks=background_tasks,
        )
    return task


@router.get("", response_model=list[TaskRead])
def list_tasks(
    project_id: int | None = None,
    assignee_id: int | None = None,
    task_status: TaskStatus | None = Query(default=None, alias="status"),
    priority: TaskPriority | None = None,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    statement = select(Task)
    if project_id is not None:
        statement = statement.where(Task.project_id == project_id)
    if assignee_id is not None:
        statement = statement.where(Task.assignee_id == assignee_id)
    if task_status is not None:
        statement = statement.where(Task.status == task_status)
    if priority is not None:
        statement = statement.where(Task.priority == priority)
    return db.scalars(statement.order_by(Task.created_at.desc())).all()


@router.get("/{task_id}", response_model=TaskRead)
def get_task(
    task_id: int,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/{task_id}", response_model=TaskRead)
def update_task(
    task_id: int,
    payload: TaskUpdate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    previous_assignee_id = task.assignee_id
    previous_due_date = task.due_date
    changes = payload.model_dump(exclude_unset=True)
    if changes.get("assignee_id") is not None and db.get(User, changes["assignee_id"]) is None:
        raise HTTPException(status_code=404, detail="Assignee not found")
    for field, value in changes.items():
        setattr(task, field, value)

    if "due_date" in changes and task.due_date != previous_due_date:
        db.execute(
            delete(Notification).where(
                Notification.kind == "deadline",
                Notification.event_key.like(f"deadline:{task.id}:%"),
            )
        )

    db.commit()
    db.refresh(task)
    if task.assignee_id is not None and task.assignee_id != previous_assignee_id:
        project = db.get(Project, task.project_id)
        create_notification(
            db,
            user_id=task.assignee_id,
            kind="assignment",
            title="You were assigned a task",
            message=f"{task.title} was assigned to you in {project.name}.",
            link="/tasks",
            background_tasks=background_tasks,
        )
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> None:
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    db.delete(task)
    db.commit()
