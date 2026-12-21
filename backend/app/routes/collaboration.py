from urllib.parse import quote

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, UploadFile, status
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models.collaboration import ProjectAttachment, ProjectComment
from app.models.project import Project
from app.models.user import User
from app.schemas.collaboration import ProjectAttachmentRead, ProjectCommentCreate, ProjectCommentRead
from app.services.notifications import create_notification


router = APIRouter(prefix="/api/projects/{project_id}/collaboration", tags=["project collaboration"])
MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024


def require_project(project_id: int, db: Session) -> Project:
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("/comments", response_model=list[ProjectCommentRead])
def list_comments(project_id: int, db: Session = Depends(get_db), _user: User = Depends(get_current_user)):
    require_project(project_id, db)
    rows = db.execute(
        select(ProjectComment, User.full_name)
        .join(User, User.id == ProjectComment.author_id)
        .where(ProjectComment.project_id == project_id)
        .order_by(ProjectComment.created_at)
    ).all()
    return [ProjectCommentRead.model_validate({**comment.__dict__, "author_name": name}) for comment, name in rows]


@router.post("/comments", response_model=ProjectCommentRead, status_code=status.HTTP_201_CREATED)
def add_comment(
    project_id: int,
    payload: ProjectCommentCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = require_project(project_id, db)
    comment = ProjectComment(project_id=project_id, author_id=user.id, body=payload.body.strip())
    if not comment.body:
        raise HTTPException(status_code=422, detail="Comment cannot be empty")
    db.add(comment)
    db.commit()
    db.refresh(comment)
    recipients = db.scalars(select(User).where(User.is_active.is_(True), User.id != user.id)).all()
    for recipient in recipients:
        create_notification(
            db,
            user_id=recipient.id,
            kind="project_update",
            title=f"Project update: {project.name}",
            message=f"{user.full_name} commented: {comment.body[:500]}",
            link="/projects",
            background_tasks=background_tasks,
        )
    db.refresh(comment)
    return ProjectCommentRead.model_validate({**comment.__dict__, "author_name": user.full_name})


@router.delete("/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_comment(project_id: int, comment_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    comment = db.get(ProjectComment, comment_id)
    if comment is None or comment.project_id != project_id:
        raise HTTPException(status_code=404, detail="Comment not found")
    if comment.author_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the author or an Admin can remove this comment")
    db.delete(comment)
    db.commit()


@router.get("/attachments", response_model=list[ProjectAttachmentRead])
def list_attachments(project_id: int, db: Session = Depends(get_db), _user: User = Depends(get_current_user)):
    require_project(project_id, db)
    rows = db.execute(
        select(ProjectAttachment, User.full_name)
        .join(User, User.id == ProjectAttachment.uploader_id)
        .where(ProjectAttachment.project_id == project_id)
        .order_by(ProjectAttachment.created_at.desc())
    ).all()
    return [ProjectAttachmentRead.model_validate({**attachment.__dict__, "uploader_name": name}) for attachment, name in rows]


@router.post("/attachments", response_model=ProjectAttachmentRead, status_code=status.HTTP_201_CREATED)
async def upload_attachment(
    project_id: int,
    file: UploadFile,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    require_project(project_id, db)
    filename = (file.filename or "").replace("\\", "/").split("/")[-1].strip()
    if not filename or len(filename) > 255:
        raise HTTPException(status_code=400, detail="Choose a file with a valid filename")
    content = await file.read(MAX_ATTACHMENT_BYTES + 1)
    if not content:
        raise HTTPException(status_code=400, detail="The selected file is empty")
    if len(content) > MAX_ATTACHMENT_BYTES:
        raise HTTPException(status_code=413, detail="Files must be 10 MB or smaller")
    attachment = ProjectAttachment(
        project_id=project_id,
        uploader_id=user.id,
        filename=filename,
        content_type=file.content_type or "application/octet-stream",
        size_bytes=len(content),
        content=content,
    )
    db.add(attachment)
    db.commit()
    db.refresh(attachment)
    recipients = db.scalars(select(User).where(User.is_active.is_(True), User.id != user.id)).all()
    for recipient in recipients:
        create_notification(
            db,
            user_id=recipient.id,
            kind="project_update",
            title=f"File shared: {project.name}",
            message=f"{user.full_name} shared {filename} in {project.name}.",
            link="/projects",
            background_tasks=background_tasks,
        )
    db.refresh(attachment)
    return ProjectAttachmentRead.model_validate({**attachment.__dict__, "uploader_name": user.full_name})


@router.get("/attachments/{attachment_id}")
def download_attachment(project_id: int, attachment_id: int, db: Session = Depends(get_db), _user: User = Depends(get_current_user)):
    attachment = db.get(ProjectAttachment, attachment_id)
    if attachment is None or attachment.project_id != project_id:
        raise HTTPException(status_code=404, detail="Attachment not found")
    return Response(
        content=attachment.content,
        media_type=attachment.content_type,
        headers={
            "Content-Disposition": f"attachment; filename*=UTF-8''{quote(attachment.filename)}",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.delete("/attachments/{attachment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_attachment(project_id: int, attachment_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    attachment = db.get(ProjectAttachment, attachment_id)
    if attachment is None or attachment.project_id != project_id:
        raise HTTPException(status_code=404, detail="Attachment not found")
    if attachment.uploader_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the uploader or an Admin can remove this file")
    db.delete(attachment)
    db.commit()
