"""Pydantic request/response schemas (the API contract).

Kept separate from the ORM models so the wire format can evolve independently of
the database layout.
"""
from __future__ import annotations

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field

from .models import FormStatus, QuestionType


# --------------------------------------------------------------------------- #
# Questions
# --------------------------------------------------------------------------- #
class QuestionBase(BaseModel):
    type: QuestionType
    title: str = ""
    description: Optional[str] = None
    required: bool = False
    options: dict[str, Any] = Field(default_factory=dict)


class QuestionCreate(QuestionBase):
    pass


class QuestionUpdate(BaseModel):
    type: Optional[QuestionType] = None
    title: Optional[str] = None
    description: Optional[str] = None
    required: Optional[bool] = None
    options: Optional[dict[str, Any]] = None


class QuestionOut(QuestionBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    order: int


# --------------------------------------------------------------------------- #
# Forms
# --------------------------------------------------------------------------- #
class FormCreate(BaseModel):
    title: str = "Untitled form"
    description: Optional[str] = None


class FormUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    settings: Optional[dict[str, Any]] = None


class FormSummary(BaseModel):
    """Lightweight shape for the dashboard list."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    description: Optional[str]
    status: FormStatus
    created_at: datetime
    updated_at: datetime
    question_count: int = 0
    response_count: int = 0  # total responses (incl. partial)
    completed_count: int = 0  # completed submissions only


class FormOut(BaseModel):
    """Full form with its ordered questions (builder + public fetch)."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    description: Optional[str]
    status: FormStatus
    settings: dict[str, Any]
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime]
    questions: list[QuestionOut] = []


# --------------------------------------------------------------------------- #
# Reordering
# --------------------------------------------------------------------------- #
class ReorderRequest(BaseModel):
    """Ordered list of question ids representing the new sequence."""

    question_ids: list[str]


# --------------------------------------------------------------------------- #
# Responses / answers
# --------------------------------------------------------------------------- #
class AnswerIn(BaseModel):
    question_id: str
    value: Any = None


class ResponseSubmit(BaseModel):
    answers: list[AnswerIn]


class ResponseStartOut(BaseModel):
    """Returned when a respondent begins a form (for partial tracking)."""

    id: str


class AnswerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    question_id: str
    value: Any = None


class ResponseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    form_id: str
    completed: bool
    created_at: datetime
    submitted_at: Optional[datetime]
    answers: list[AnswerOut] = []


class ResponseListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    completed: bool
    submitted_at: Optional[datetime]
    created_at: datetime
    answers: list[AnswerOut] = []


# --------------------------------------------------------------------------- #
# Summary statistics
# --------------------------------------------------------------------------- #
class QuestionStat(BaseModel):
    question_id: str
    title: str
    type: QuestionType
    answered: int
    # For choice/rating/yes-no: option label -> count. Empty for free text.
    breakdown: dict[str, int] = Field(default_factory=dict)
    # For rating/number: average value when meaningful.
    average: Optional[float] = None


class FormStats(BaseModel):
    form_id: str
    total_views: int  # started responses
    total_submissions: int  # completed responses
    completion_rate: float
    questions: list[QuestionStat] = []
