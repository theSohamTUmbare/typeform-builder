"""Server-side answer validation.

The respondent flow validates on the client for UX, but the server re-validates
every submission so the stored data is always trustworthy (a required field can
never be blank, an email is always well-formed, a number is always numeric).
"""
from __future__ import annotations

import re

from .models import Question, QuestionType

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _is_blank(value) -> bool:
    if value is None:
        return True
    if isinstance(value, str) and value.strip() == "":
        return True
    if isinstance(value, (list, dict)) and len(value) == 0:
        return True
    return False


def validate_answer(question: Question, value) -> str | None:
    """Return an error message if `value` is invalid for `question`, else None."""
    if _is_blank(value):
        if question.required:
            return "This question is required."
        return None  # optional + empty is fine

    qtype = question.type

    if qtype == QuestionType.email:
        if not isinstance(value, str) or not EMAIL_RE.match(value.strip()):
            return "Please enter a valid email address."

    elif qtype == QuestionType.number:
        try:
            float(value)
        except (TypeError, ValueError):
            return "Please enter a valid number."

    elif qtype == QuestionType.rating:
        max_rating = int(question.options.get("max", 5))
        try:
            rating = int(value)
        except (TypeError, ValueError):
            return "Please provide a rating."
        if rating < 1 or rating > max_rating:
            return f"Rating must be between 1 and {max_rating}."

    elif qtype == QuestionType.yes_no:
        if str(value).lower() not in {"yes", "no", "true", "false"}:
            return "Please choose Yes or No."

    elif qtype in (QuestionType.multiple_choice, QuestionType.dropdown):
        choices = [c.get("label") if isinstance(c, dict) else c
                   for c in question.options.get("choices", [])]
        allow_multiple = question.options.get("allow_multiple", False)
        selected = value if isinstance(value, list) else [value]
        if not allow_multiple and len(selected) > 1:
            return "Only one choice is allowed."
        for sel in selected:
            if choices and sel not in choices:
                return "Invalid choice selected."

    return None


def validate_submission(questions: list[Question], answers_by_qid: dict) -> dict[str, str]:
    """Validate a whole submission. Returns {question_id: error_message}."""
    errors: dict[str, str] = {}
    for q in questions:
        err = validate_answer(q, answers_by_qid.get(q.id))
        if err:
            errors[q.id] = err
    return errors


END_TARGET = "__end__"


def _resolve_next(question: Question, idx: int, value, questions: list[Question]):
    """Mirror of the client's branching resolver: given an answer, return the
    next question index, or "end". Falls back to the next question in order."""
    rules = (question.options or {}).get("logic")
    if isinstance(rules, list) and rules:
        answer_val = value[0] if isinstance(value, list) else value
        answer_str = "" if answer_val is None else str(answer_val)
        for rule in rules:
            if isinstance(rule, dict) and rule.get("value") == answer_str:
                target = rule.get("to")
                if target == END_TARGET:
                    return "end"
                for i, q in enumerate(questions):
                    if q.id == target:
                        return i
    return idx + 1 if idx + 1 <= len(questions) - 1 else "end"


def reachable_questions(
    questions: list[Question], answers_by_qid: dict
) -> list[Question]:
    """Walk the branching path a respondent actually took, so submission
    validation only considers questions they were shown — questions skipped by
    logic jumps are never required."""
    path: list[Question] = []
    idx = 0
    visited: set[str] = set()
    while 0 <= idx < len(questions):
        q = questions[idx]
        if q.id in visited:  # guard against accidental loops
            break
        visited.add(q.id)
        path.append(q)
        nxt = _resolve_next(q, idx, answers_by_qid.get(q.id), questions)
        if nxt == "end":
            break
        idx = nxt
    return path
