from pydantic import BaseModel


class DashboardSummary(BaseModel):
    total_projects: int
    active_projects: int
    completed_projects: int
    on_hold_projects: int
    total_tasks: int
    todo_tasks: int
    in_progress_tasks: int
    completed_tasks: int
    logged_minutes: int
    logged_hours: float
