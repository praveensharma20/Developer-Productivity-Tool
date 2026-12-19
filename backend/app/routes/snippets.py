from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models.snippet import Snippet
from app.models.user import User
from app.schemas.snippet import SnippetCreate, SnippetRead, SnippetUpdate


router = APIRouter(prefix="/api/snippets", tags=["snippets"])


@router.post("", response_model=SnippetRead, status_code=status.HTTP_201_CREATED)
def create_snippet(
    payload: SnippetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    snippet = Snippet(user_id=current_user.id, **payload.model_dump())
    db.add(snippet)
    db.commit()
    db.refresh(snippet)
    return snippet


@router.get("", response_model=list[SnippetRead])
def list_snippets(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    return db.scalars(
        select(Snippet)
        .where(Snippet.user_id == current_user.id)
        .order_by(Snippet.updated_at.desc(), Snippet.id.desc())
    ).all()


@router.patch("/{snippet_id}", response_model=SnippetRead)
def update_snippet(
    snippet_id: int,
    payload: SnippetUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    snippet = db.scalar(
        select(Snippet).where(
            Snippet.id == snippet_id, Snippet.user_id == current_user.id
        )
    )
    if snippet is None:
        raise HTTPException(status_code=404, detail="Snippet not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(snippet, field, value)
    db.commit()
    db.refresh(snippet)
    return snippet


@router.delete("/{snippet_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_snippet(
    snippet_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    snippet = db.scalar(
        select(Snippet).where(
            Snippet.id == snippet_id, Snippet.user_id == current_user.id
        )
    )
    if snippet is None:
        raise HTTPException(status_code=404, detail="Snippet not found")
    db.delete(snippet)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
