from app.routes.auth import router as auth_router
from app.routes.bugs import router as bugs_router
from app.routes.collaboration import router as collaboration_router
from app.routes.notifications import router as notifications_router
from app.routes.admin import router as admin_router
from app.routes.dashboard import router as dashboard_router
from app.routes.projects import router as projects_router
from app.routes.snippets import router as snippets_router
from app.routes.productivity_prediction import router as productivity_prediction_router
from app.routes.tasks import router as tasks_router
from app.routes.team import router as team_router
from app.routes.work_logs import router as work_logs_router

__all__ = [
    "auth_router",
    "bugs_router",
    "collaboration_router",
    "notifications_router",
    "admin_router",
    "dashboard_router",
    "projects_router",
    "snippets_router",
    "productivity_prediction_router",
    "tasks_router",
    "team_router",
    "work_logs_router",
]
