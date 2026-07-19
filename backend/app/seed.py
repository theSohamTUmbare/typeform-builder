"""Seed the database with sample forms and responses.

Run with:  python -m app.seed   (from the backend/ directory)

Creates a couple of published forms spanning every question type, plus a handful
of realistic responses, so the app is immediately usable after setup. Running it
again resets the seeded data (idempotent by wiping first).
"""
from __future__ import annotations

import random
from datetime import datetime, timedelta, timezone

from .database import Base, SessionLocal, engine
from .models import (
    Answer,
    Form,
    FormStatus,
    Question,
    QuestionType,
    Response,
)


def _reset():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


def _q(order, type_, title, **kw):
    return Question(type=type_, title=title, order=order,
                    required=kw.pop("required", False),
                    description=kw.pop("description", None),
                    options=kw.pop("options", {}))


def seed():
    _reset()
    db = SessionLocal()
    try:
        # ---- Form 1: Customer feedback survey (published) ------------------ #
        feedback = Form(
            title="Customer Satisfaction Survey",
            description="Help us improve — it takes less than a minute.",
            status=FormStatus.published,
            published_at=datetime.now(timezone.utc),
            settings={
                "theme": "default",
                "thank_you": {
                    "title": "Thank you! 🎉",
                    "message": "Your feedback means the world to us.",
                },
            },
        )
        feedback.questions = [
            _q(0, QuestionType.short_text, "What's your name?",
               description="So we know who to thank."),
            _q(1, QuestionType.email, "What's your email address?", required=True),
            _q(2, QuestionType.rating, "How would you rate your overall experience?",
               required=True, options={"max": 5}),
            _q(3, QuestionType.multiple_choice, "Which features do you use the most?",
               options={"allow_multiple": True, "choices": [
                   {"label": "Dashboard"}, {"label": "Reports"},
                   {"label": "Integrations"}, {"label": "Mobile app"}]}),
            # Basic branching (bonus): happy responders skip straight to the end;
            # only those who wouldn't recommend us get asked for comments.
            _q(4, QuestionType.yes_no, "Would you recommend us to a friend?",
               required=True,
               options={"logic": [{"value": "yes", "to": "__end__"}]}),
            _q(5, QuestionType.long_text, "What could we do better?",
               description="Optional — we read every response."),
        ]
        db.add(feedback)

        # ---- Form 2: Event registration (published) ----------------------- #
        event = Form(
            title="Tech Conference 2026 — Registration",
            description="Reserve your spot at the biggest dev event of the year.",
            status=FormStatus.published,
            published_at=datetime.now(timezone.utc),
            settings={"theme": "indigo", "thank_you": {
                "title": "You're registered! ✅",
                "message": "Check your inbox for confirmation details."}},
        )
        event.questions = [
            _q(0, QuestionType.short_text, "Full name", required=True),
            _q(1, QuestionType.email, "Email", required=True),
            _q(2, QuestionType.dropdown, "Which track are you most interested in?",
               required=True, options={"choices": [
                   {"label": "Frontend"}, {"label": "Backend"},
                   {"label": "AI / ML"}, {"label": "DevOps"}]}),
            _q(3, QuestionType.number, "How many years have you been coding?"),
            _q(4, QuestionType.yes_no, "Will you attend the after-party?"),
        ]
        db.add(event)

        # ---- Form 3: Product idea (draft) --------------------------------- #
        draft = Form(
            title="Product Feedback (Draft)",
            description="Internal draft — not yet published.",
            status=FormStatus.draft,
        )
        draft.questions = [
            _q(0, QuestionType.long_text, "What should we build next?"),
            _q(1, QuestionType.rating, "How important is this to you?",
               options={"max": 5}),
        ]
        db.add(draft)

        db.flush()  # assign ids

        # ---- Sample responses for the feedback form ----------------------- #
        names = ["Aarav", "Diya", "Kabir", "Meera", "Rohan", "Sara", "Vivaan"]
        comments = [
            "Love the product, keep it up!",
            "The mobile app could be faster.",
            "Great support team.",
            "Would like more integrations.",
            "",
        ]
        for i in range(7):
            completed = i < 6  # 6 completed, 1 partial -> completion rate < 100%
            r = Response(
                form_id=feedback.id,
                completed=completed,
                created_at=datetime.now(timezone.utc) - timedelta(days=i, hours=i),
                submitted_at=(datetime.now(timezone.utc) - timedelta(days=i))
                if completed else None,
            )
            db.add(r)
            db.flush()
            if not completed:
                # partial: answered only the first couple of questions
                _add(db, r, feedback.questions[0], names[i])
                _add(db, r, feedback.questions[1], f"{names[i].lower()}@example.com")
                continue
            _add(db, r, feedback.questions[0], names[i])
            _add(db, r, feedback.questions[1], f"{names[i].lower()}@example.com")
            _add(db, r, feedback.questions[2], random.randint(3, 5))
            _add(db, r, feedback.questions[3],
                 random.sample(["Dashboard", "Reports", "Integrations", "Mobile app"],
                               k=random.randint(1, 2)))
            _add(db, r, feedback.questions[4], random.choice(["yes", "yes", "no"]))
            _add(db, r, feedback.questions[5], comments[i % len(comments)])

        # ---- Sample responses for the event form -------------------------- #
        for i in range(4):
            r = Response(
                form_id=event.id,
                completed=True,
                created_at=datetime.now(timezone.utc) - timedelta(days=i),
                submitted_at=datetime.now(timezone.utc) - timedelta(days=i),
            )
            db.add(r)
            db.flush()
            _add(db, r, event.questions[0], names[i])
            _add(db, r, event.questions[1], f"{names[i].lower()}@example.com")
            _add(db, r, event.questions[2],
                 random.choice(["Frontend", "Backend", "AI / ML", "DevOps"]))
            _add(db, r, event.questions[3], random.randint(1, 12))
            _add(db, r, event.questions[4], random.choice(["yes", "no"]))

        db.commit()
        print("Seeded 3 forms (2 published, 1 draft) with sample responses.")
    finally:
        db.close()


def _add(db, response, question, value):
    db.add(Answer(response_id=response.id, question_id=question.id, value=value))


def seed_if_empty():
    """Seed only when the database has no forms yet.

    Used on startup in deployed environments (AUTO_SEED=true) so the hosted demo
    always ships with sample data, without wiping data on every restart.
    """
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        has_any = db.query(Form).first() is not None
    finally:
        db.close()
    if not has_any:
        seed()


if __name__ == "__main__":
    seed()
