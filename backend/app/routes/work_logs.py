from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models.task import Task
from app.models.user import User
from app.models.work_log import WorkLog
from app.schemas.work_log import WorkLogCreate, WorkLogRead, WorkLogUpdate


router = APIRouter(prefix="/api/work-logs", tags=["work logs"])


@router.post("", response_model=WorkLogRead, status_code=status.HTTP_201_CREATED)
def create_work_log(
    payload: WorkLogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.task_id is not None:
        task = db.get(Task, payload.task_id)
        if task is None:
            raise HTTPException(status_code=404, detail="Task not found")
        if task.assignee_id is not None and task.assignee_id != current_user.id:
            raise HTTPException(status_code=403, detail="Task is assigned to another user")

    work_log = WorkLog(user_id=current_user.id, **payload.model_dump())
    db.add(work_log)
    db.commit()
    db.refresh(work_log)
    return work_log


@router.get("", response_model=list[WorkLogRead])
def list_work_logs(
    start_date: date | None = None,
    end_date: date | None = None,
    task_id: int | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if start_date is not None and end_date is not None and start_date > end_date:
        raise HTTPException(
            status_code=422, detail="start_date must be on or before end_date"
        )

    statement = select(WorkLog).where(WorkLog.user_id == current_user.id)
    if start_date is not None:
        statement = statement.where(WorkLog.work_date >= start_date)
    if end_date is not None:
        statement = statement.where(WorkLog.work_date <= end_date)
    if task_id is not None:
        statement = statement.where(WorkLog.task_id == task_id)
    statement = statement.order_by(WorkLog.work_date.desc(), WorkLog.id.desc())
    statement = statement.offset(offset).limit(limit)
    return db.scalars(statement).all()


@router.patch("/{work_log_id}", response_model=WorkLogRead)
def update_work_log(
    work_log_id: int,
    payload: WorkLogUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    work_log = db.scalar(
        select(WorkLog).where(
            WorkLog.id == work_log_id,
            WorkLog.user_id == current_user.id,
        )
    )
    if work_log is None:
        raise HTTPException(status_code=404, detail="Work log not found")

    changes = payload.model_dump(exclude_unset=True)
    if changes.get("task_id") is not None:
        task = db.get(Task, changes["task_id"])
        if task is None:
            raise HTTPException(status_code=404, detail="Task not found")
        if task.assignee_id is not None and task.assignee_id != current_user.id:
            raise HTTPException(status_code=403, detail="Task is assigned to another user")
    for field, value in changes.items():
        setattr(work_log, field, value)

    db.commit()
    db.refresh(work_log)
    return work_log


@router.delete("/{work_log_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_work_log(
    work_log_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    work_log = db.scalar(
        select(WorkLog).where(
            WorkLog.id == work_log_id,
            WorkLog.user_id == current_user.id,
        )
    )
    if work_log is None:
        raise HTTPException(status_code=404, detail="Work log not found")

    db.delete(work_log)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
