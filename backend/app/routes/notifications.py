from datetime import date, timedelta

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models.notification import Notification
from app.models.project import Project
from app.models.task import Task
from app.models.user import User
from app.schemas.notification import NotificationRead
from app.services.notifications import create_notification


router = APIRouter(prefix="/api/notifications", tags=["notifications"])


@router.get("", response_model=list[NotificationRead])
def list_notifications(
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    create_due_date_notifications(db, background_tasks)
    return db.scalars(
        select(Notification)
        .where(Notification.user_id == user.id)
        .order_by(Notification.created_at.desc(), Notification.id.desc())
        .limit(100)
    ).all()


@router.patch("/{notification_id}/read", response_model=NotificationRead)
def mark_notification_read(notification_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    notification = db.get(Notification, notification_id)
    if notification is None or notification.user_id != user.id:
        raise HTTPException(status_code=404, detail="Notification not found")
    notification.is_read = True
    db.commit()
    db.refresh(notification)
    return notification


@router.patch("/read-all", status_code=status.HTTP_204_NO_CONTENT)
def mark_all_notifications_read(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.query(Notification).filter(Notification.user_id == user.id, Notification.is_read.is_(False)).update(
        {Notification.is_read: True}, synchronize_session=False
    )
    db.commit()


def create_due_date_notifications(db: Session, background_tasks: BackgroundTasks) -> None:
    today = date.today()
    task_rows = db.execute(
        select(Task, Project.name, Project.owner_id, Project.team_id)
        .join(Project, Project.id == Task.project_id)
        .outerjoin(User, User.id == Task.assignee_id)
        .where(
            Task.status != "completed",
            Task.due_date <= today + timedelta(days=7),
            Task.due_date >= today - timedelta(days=7),
        )
    ).all()
    for task, project_name, owner_id, team_id in task_rows:
        due_text = task.due_date.strftime("%b %d, %Y")
        if task.assignee_id is not None:
            recipients = db.scalars(select(User.id).where(User.id == task.assignee_id, User.is_active.is_(True))).all()
        elif owner_id is not None:
            recipients = db.scalars(select(User.id).where(User.id == owner_id, User.is_active.is_(True))).all()
        elif team_id is not None:
            recipients = db.scalars(select(User.id).where(User.team_id == team_id, User.is_active.is_(True))).all()
        else:
            recipients = db.scalars(select(User.id).where(User.is_active.is_(True))).all()

        for user_id in recipients:
            create_notification(
                db,
                user_id=user_id,
                kind="deadline",
                title="Task deadline reminder",
                message=f"{task.title} for {project_name} is due {due_text}.",
                link="/tasks",
                event_key=f"deadline:{task.id}:{task.due_date.isoformat()}:{today.isoformat()}:{user_id}",
                background_tasks=background_tasks,
            )
