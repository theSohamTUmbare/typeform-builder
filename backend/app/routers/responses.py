"""Results endpoints — view responses, per-question summary stats, CSV export."""
from __future__ import annotations

import csv
import io

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Form, Question, QuestionType, Response
from .. import schemas

router = APIRouter(prefix="/api/forms", tags=["responses"])


def _get_form_or_404(db: Session, form_id: str) -> Form:
    form = db.get(Form, form_id)
    if form is None:
        raise HTTPException(status_code=404, detail="Form not found")
    return form


def _completed_responses(db: Session, form_id: str) -> list[Response]:
    return db.scalars(
        select(Response)
        .where(Response.form_id == form_id, Response.completed.is_(True))
        .order_by(Response.submitted_at.desc())
    ).all()


@router.get("/{form_id}/responses", response_model=list[schemas.ResponseListItem])
def list_responses(form_id: str, db: Session = Depends(get_db)):
    """All completed submissions for a form (newest first)."""
    _get_form_or_404(db, form_id)
    return _completed_responses(db, form_id)


@router.get("/{form_id}/responses/{response_id}", response_model=schemas.ResponseOut)
def get_response(form_id: str, response_id: str, db: Session = Depends(get_db)):
    response = db.get(Response, response_id)
    if response is None or response.form_id != form_id:
        raise HTTPException(status_code=404, detail="Response not found")
    return response


def _as_display(value) -> str:
    if value is None:
        return ""
    if isinstance(value, list):
        return ", ".join(str(v) for v in value)
    return str(value)


@router.get("/{form_id}/stats", response_model=schemas.FormStats)
def form_stats(form_id: str, db: Session = Depends(get_db)):
    """Summary statistics: completion rate plus per-question breakdowns."""
    _get_form_or_404(db, form_id)

    all_responses = db.scalars(
        select(Response).where(Response.form_id == form_id)
    ).all()
    total_views = len(all_responses)
    completed = [r for r in all_responses if r.completed]
    total_submissions = len(completed)
    completion_rate = (
        round(total_submissions / total_views * 100, 1) if total_views else 0.0
    )

    questions = db.scalars(
        select(Question).where(Question.form_id == form_id).order_by(Question.order)
    ).all()

    # Gather answers per question across completed responses.
    answers_by_q: dict[str, list] = {q.id: [] for q in questions}
    for r in completed:
        for a in r.answers:
            if a.question_id in answers_by_q and a.value is not None and a.value != "":
                answers_by_q[a.question_id].append(a.value)

    stats: list[schemas.QuestionStat] = []
    for q in questions:
        values = answers_by_q[q.id]
        breakdown: dict[str, int] = {}
        average = None

        if q.type in (QuestionType.multiple_choice, QuestionType.dropdown, QuestionType.yes_no):
            for v in values:
                for item in (v if isinstance(v, list) else [v]):
                    key = str(item)
                    breakdown[key] = breakdown.get(key, 0) + 1
        elif q.type == QuestionType.rating:
            nums = []
            for v in values:
                try:
                    n = int(v)
                    nums.append(n)
                    breakdown[str(n)] = breakdown.get(str(n), 0) + 1
                except (TypeError, ValueError):
                    continue
            if nums:
                average = round(sum(nums) / len(nums), 2)
        elif q.type == QuestionType.number:
            nums = []
            for v in values:
                try:
                    nums.append(float(v))
                except (TypeError, ValueError):
                    continue
            if nums:
                average = round(sum(nums) / len(nums), 2)

        stats.append(
            schemas.QuestionStat(
                question_id=q.id,
                title=q.title,
                type=q.type,
                answered=len(values),
                breakdown=breakdown,
                average=average,
            )
        )

    return schemas.FormStats(
        form_id=form_id,
        total_views=total_views,
        total_submissions=total_submissions,
        completion_rate=completion_rate,
        questions=stats,
    )


@router.get("/{form_id}/responses.csv")
def export_csv(form_id: str, db: Session = Depends(get_db)):
    """Export all completed responses as a CSV download (bonus feature)."""
    form = _get_form_or_404(db, form_id)
    questions = sorted(form.questions, key=lambda q: q.order)
    responses = _completed_responses(db, form_id)

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    header = ["Response ID", "Submitted At"] + [q.title or "(untitled)" for q in questions]
    writer.writerow(header)

    for r in responses:
        by_qid = {a.question_id: a.value for a in r.answers}
        row = [r.id, r.submitted_at.isoformat() if r.submitted_at else ""]
        row += [_as_display(by_qid.get(q.id)) for q in questions]
        writer.writerow(row)

    buffer.seek(0)
    filename = f"{form.title or 'form'}-responses.csv".replace(" ", "_")
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
