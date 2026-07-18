"""Question endpoints — add, edit, delete, and reorder questions on a form."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Form, Question
from .. import schemas

router = APIRouter(prefix="/api", tags=["questions"])


def _get_form_or_404(db: Session, form_id: str) -> Form:
    form = db.get(Form, form_id)
    if form is None:
        raise HTTPException(status_code=404, detail="Form not found")
    return form


def _get_question_or_404(db: Session, question_id: str) -> Question:
    q = db.get(Question, question_id)
    if q is None:
        raise HTTPException(status_code=404, detail="Question not found")
    return q


@router.post("/forms/{form_id}/questions", response_model=schemas.QuestionOut, status_code=201)
def add_question(
    form_id: str, payload: schemas.QuestionCreate, db: Session = Depends(get_db)
):
    _get_form_or_404(db, form_id)
    # Append to the end: next order = current max + 1.
    max_order = db.scalar(
        select(func.max(Question.order)).where(Question.form_id == form_id)
    )
    question = Question(
        form_id=form_id,
        type=payload.type,
        title=payload.title,
        description=payload.description,
        required=payload.required,
        options=payload.options,
        order=(max_order + 1) if max_order is not None else 0,
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return question


@router.patch("/questions/{question_id}", response_model=schemas.QuestionOut)
def update_question(
    question_id: str, payload: schemas.QuestionUpdate, db: Session = Depends(get_db)
):
    question = _get_question_or_404(db, question_id)
    data = payload.model_dump(exclude_unset=True)
    for field in ("type", "title", "description", "required", "options"):
        if field in data and data[field] is not None:
            setattr(question, field, data[field])
    db.commit()
    db.refresh(question)
    return question


@router.delete("/questions/{question_id}", status_code=204)
def delete_question(question_id: str, db: Session = Depends(get_db)):
    question = _get_question_or_404(db, question_id)
    db.delete(question)
    db.commit()


@router.post("/forms/{form_id}/questions/reorder", response_model=list[schemas.QuestionOut])
def reorder_questions(
    form_id: str, payload: schemas.ReorderRequest, db: Session = Depends(get_db)
):
    """Persist a new question order from the builder's drag-and-drop."""
    _get_form_or_404(db, form_id)
    questions = {
        q.id: q
        for q in db.scalars(select(Question).where(Question.form_id == form_id)).all()
    }
    for index, qid in enumerate(payload.question_ids):
        if qid in questions:
            questions[qid].order = index
    db.commit()
    ordered = db.scalars(
        select(Question).where(Question.form_id == form_id).order_by(Question.order)
    ).all()
    return ordered
