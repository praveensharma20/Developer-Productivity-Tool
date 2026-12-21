import logging

from fastapi import BackgroundTasks
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.database import settings
from app.models.notification import Notification
from app.models.user import User
from app.services.email import send_notification_email


logger = logging.getLogger(__name__)


def create_notification(
    db: Session,
    *,
    user_id: int,
    kind: str,
    title: str,
    message: str,
    link: str,
    event_key: str | None = None,
    background_tasks: BackgroundTasks | None = None,
) -> Notification | None:
    notification = Notification(
        user_id=user_id,
        kind=kind,
        title=title,
        message=message,
        link=link,
        event_key=event_key,
    )
    db.add(notification)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return None
    db.refresh(notification)

    user = db.get(User, user_id)
    if (
        user
        and user.is_active
        and background_tasks
        and settings.EMAIL_NOTIFICATIONS_ENABLED
        and settings.SMTP_HOST
        and settings.EMAIL_FROM
    ):
        background_tasks.add_task(send_notification_email, user.email, title, message, link)
    return notification
