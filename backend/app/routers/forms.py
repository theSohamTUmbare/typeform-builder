"""Form management endpoints (creator side).

List, create, read, rename/update, duplicate, delete, and publish/unpublish
forms. Authentication is intentionally omitted per the assignment ("assume a
default logged-in creator"): every form belongs to the single implicit creator.
"""
from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Answer, Form, FormStatus, Question, Response
from .. import schemas

router = APIRouter(prefix="/api/forms", tags=["forms"])


def _get_form_or_404(db: Session, form_id: str) -> Form:
    form = db.get(Form, form_id)
    if form is None:
        raise HTTPException(status_code=404, detail="Form not found")
    return form


@router.get("", response_model=list[schemas.FormSummary])
def list_forms(db: Session = Depends(get_db)):
    """Dashboard list: every form with its question and (completed) response counts."""
    forms = db.scalars(select(Form).order_by(Form.updated_at.desc())).all()

    # Count questions and completed responses per form in two grouped queries
    # rather than N+1 lookups.
    q_counts = dict(
        db.execute(
            select(Question.form_id, func.count(Question.id)).group_by(Question.form_id)
        ).all()
    )
    total_counts = dict(
        db.execute(
            select(Response.form_id, func.count(Response.id)).group_by(Response.form_id)
        ).all()
    )
    completed_counts = dict(
        db.execute(
            select(Response.form_id, func.count(Response.id))
            .where(Response.completed.is_(True))
            .group_by(Response.form_id)
        ).all()
    )

    result = []
    for f in forms:
        result.append(
            schemas.FormSummary(
                id=f.id,
                title=f.title,
                description=f.description,
                status=f.status,
                created_at=f.created_at,
                updated_at=f.updated_at,
                question_count=q_counts.get(f.id, 0),
                response_count=total_counts.get(f.id, 0),
                completed_count=completed_counts.get(f.id, 0),
            )
        )
    return result


@router.post("", response_model=schemas.FormOut, status_code=201)
def create_form(payload: schemas.FormCreate, db: Session = Depends(get_db)):
    form = Form(title=payload.title or "Untitled form", description=payload.description)
    db.add(form)
    db.commit()
    db.refresh(form)
    return form


@router.get("/{form_id}", response_model=schemas.FormOut)
def get_form(form_id: str, db: Session = Depends(get_db)):
    return _get_form_or_404(db, form_id)


@router.patch("/{form_id}", response_model=schemas.FormOut)
def update_form(form_id: str, payload: schemas.FormUpdate, db: Session = Depends(get_db)):
    """Rename a form or update its description/settings (theme, thank-you copy)."""
    form = _get_form_or_404(db, form_id)
    data = payload.model_dump(exclude_unset=True)
    if "title" in data and data["title"] is not None:
        form.title = data["title"]
    if "description" in data:
        form.description = data["description"]
    if "settings" in data and data["settings"] is not None:
        # Merge so partial settings updates don't clobber the rest.
        form.settings = {**(form.settings or {}), **data["settings"]}
    db.commit()
    db.refresh(form)
    return form


@router.delete("/{form_id}", status_code=204)
def delete_form(form_id: str, db: Session = Depends(get_db)):
    form = _get_form_or_404(db, form_id)
    db.delete(form)
    db.commit()


@router.post("/{form_id}/duplicate", response_model=schemas.FormOut, status_code=201)
def duplicate_form(form_id: str, db: Session = Depends(get_db)):
    """Deep-copy a form and its questions. The copy starts as a draft."""
    original = _get_form_or_404(db, form_id)
    copy = Form(
        title=f"{original.title} (copy)",
        description=original.description,
        status=FormStatus.draft,
        settings=dict(original.settings or {}),
    )
    db.add(copy)
    db.flush()  # assign copy.id before attaching questions

    for q in original.questions:
        db.add(
            Question(
                form_id=copy.id,
                type=q.type,
                title=q.title,
                description=q.description,
                required=q.required,
                order=q.order,
                options=dict(q.options or {}),
            )
        )
    db.commit()
    db.refresh(copy)
    return copy


@router.post("/{form_id}/publish", response_model=schemas.FormOut)
def publish_form(form_id: str, db: Session = Depends(get_db)):
    form = _get_form_or_404(db, form_id)
    if not form.questions:
        raise HTTPException(
            status_code=400, detail="Add at least one question before publishing."
        )
    form.status = FormStatus.published
    form.published_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(form)
    return form


@router.post("/{form_id}/unpublish", response_model=schemas.FormOut)
def unpublish_form(form_id: str, db: Session = Depends(get_db)):
    form = _get_form_or_404(db, form_id)
    form.status = FormStatus.draft
    db.commit()
    db.refresh(form)
    return form
