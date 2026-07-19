"""Public respondent endpoints — no authentication required.

These power the shareable one-question-at-a-time fill experience. Only
*published* forms are reachable here.
"""
from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Answer, Form, FormStatus, Response
from ..validation import reachable_questions, validate_submission
from .. import schemas

router = APIRouter(prefix="/api/public/forms", tags=["public"])


def _get_published_form_or_404(db: Session, form_id: str) -> Form:
    form = db.get(Form, form_id)
    if form is None or form.status != FormStatus.published:
        # Same error whether missing or unpublished, so drafts aren't discoverable.
        raise HTTPException(status_code=404, detail="Form not found or not published")
    return form


@router.get("/{form_id}", response_model=schemas.FormOut)
def get_public_form(form_id: str, db: Session = Depends(get_db)):
    """Fetch a published form and its questions for the respondent to fill."""
    return _get_published_form_or_404(db, form_id)


@router.post("/{form_id}/start", response_model=schemas.ResponseStartOut, status_code=201)
def start_response(form_id: str, db: Session = Depends(get_db)):
    """Create an in-progress response when a respondent opens the form.

    Enables partial-response / completion-rate tracking: a response exists as
    soon as someone starts, and is marked completed only on submit.
    """
    _get_published_form_or_404(db, form_id)
    response = Response(form_id=form_id, completed=False)
    db.add(response)
    db.commit()
    db.refresh(response)
    return response


@router.post("/{form_id}/submit", response_model=schemas.ResponseOut)
def submit_response(
    form_id: str,
    payload: schemas.ResponseSubmit,
    response_id: str | None = None,
    db: Session = Depends(get_db),
):
    """Validate and store a completed submission, then return it.

    If `response_id` (from /start) is supplied, that in-progress response is
    completed in place; otherwise a fresh completed response is created.
    """
    form = _get_published_form_or_404(db, form_id)

    answers_by_qid = {a.question_id: a.value for a in payload.answers}
    # Only validate the questions the respondent actually reached — branching
    # (logic jumps) can legitimately skip later questions, including required
    # ones, so validating the whole form would wrongly reject the submission.
    path = reachable_questions(form.questions, answers_by_qid)
    errors = validate_submission(path, answers_by_qid)
    if errors:
        raise HTTPException(status_code=422, detail={"errors": errors})

    response: Response | None = None
    if response_id:
        response = db.get(Response, response_id)
        if response is None or response.form_id != form_id:
            response = None  # stale/foreign id — fall through to a new response
    if response is None:
        response = Response(form_id=form_id)
        db.add(response)
        db.flush()

    # Replace any partial answers, then store the submitted set.
    for existing in list(response.answers):
        db.delete(existing)
    valid_qids = {q.id for q in form.questions}
    for qid, value in answers_by_qid.items():
        if qid in valid_qids and value is not None and value != "":
            db.add(Answer(response_id=response.id, question_id=qid, value=value))

    response.completed = True
    response.submitted_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(response)
    return response
