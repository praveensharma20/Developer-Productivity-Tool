from app.routes.auth import router as auth_router
from app.routes.projects import router as projects_router
from app.routes.tasks import router as tasks_router

__all__ = ["auth_router", "projects_router", "tasks_router"]
