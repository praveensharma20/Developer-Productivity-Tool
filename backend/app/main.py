import asyncio

from fastapi import BackgroundTasks, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import (
    admin_router,
    auth_router,
    bugs_router,
    collaboration_router,
    notifications_router,
    dashboard_router,
    productivity_prediction_router,
    projects_router,
    snippets_router,
    tasks_router,
    team_router,
    work_logs_router,
)
from app.database.database import SessionLocal, settings
from app.routes.notifications import create_due_date_notifications


app = FastAPI(
    title="Developer Productivity Tool API",
    version="0.1.0",
    description="API for projects, tasks, and developer productivity.",
)

_notification_scheduler: asyncio.Task | None = None


async def _deadline_reminder_loop() -> None:
    while True:
        db = SessionLocal()
        background_tasks = BackgroundTasks()
        try:
            create_due_date_notifications(db, background_tasks)
        except Exception:
            db.rollback()
            import logging
            logging.getLogger(__name__).exception("Could not create deadline reminders")
        finally:
            db.close()
        if background_tasks.tasks:
            await background_tasks()
        await asyncio.sleep(3600)


@app.on_event("startup")
async def start_deadline_reminders() -> None:
    global _notification_scheduler
    _notification_scheduler = asyncio.create_task(_deadline_reminder_loop())


@app.on_event("shutdown")
async def stop_deadline_reminders() -> None:
    if _notification_scheduler:
        _notification_scheduler.cancel()
        try:
            await _notification_scheduler
        except asyncio.CancelledError:
            pass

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
app.include_router(notifications_router)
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
