from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import (
    admin_router,
    auth_router,
    bugs_router,
    collaboration_router,
    dashboard_router,
    productivity_prediction_router,
    projects_router,
    snippets_router,
    tasks_router,
    team_router,
    work_logs_router,
)
from app.database.database import settings


app = FastAPI(
    title="Developer Productivity Tool API",
    version="0.1.0",
    description="API for projects, tasks, and developer productivity.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.CORS_ORIGINS.split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(projects_router)
app.include_router(bugs_router)
app.include_router(collaboration_router)
app.include_router(snippets_router)
app.include_router(tasks_router)
app.include_router(team_router)
app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(dashboard_router)
app.include_router(work_logs_router)
app.include_router(productivity_prediction_router)


@app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}
