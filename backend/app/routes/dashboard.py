from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models.project import Project
from app.models.task import Task
from app.models.user import User
from app.models.work_log import WorkLog
from app.schemas.dashboard import DashboardSummary


router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Projects and tasks are shared in the current MVP; work-log totals are per user.
    project_counts = db.execute(
        select(Project.status, func.count(Project.id)).group_by(Project.status)
    ).all()
    task_counts = db.execute(
        select(Task.status, func.count(Task.id)).group_by(Task.status)
    ).all()
    logged_minutes = db.scalar(
        select(func.coalesce(func.sum(WorkLog.duration_minutes), 0)).where(
            WorkLog.user_id == current_user.id
        )
    )

    projects = dict(project_counts)
    tasks = dict(task_counts)
    minutes = int(logged_minutes or 0)
    return DashboardSummary(
        total_projects=sum(projects.values()),
        active_projects=projects.get("active", 0),
        completed_projects=projects.get("completed", 0),
        on_hold_projects=projects.get("on_hold", 0),
        total_tasks=sum(tasks.values()),
        todo_tasks=tasks.get("todo", 0),
        in_progress_tasks=tasks.get("in_progress", 0),
        completed_tasks=tasks.get("completed", 0),
        logged_minutes=minutes,
        logged_hours=round(minutes / 60, 2),
    )
