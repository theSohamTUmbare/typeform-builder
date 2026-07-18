"""FastAPI application entry point.

Wires up CORS, creates tables on startup, and mounts the routers. Interactive
API docs are available at /docs once the server is running.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import Base, engine
from .routers import forms, public, questions, responses

# Create tables if they don't exist. (For an assignment SQLite app this is
# simpler than a migration tool; a real project would use Alembic.)
Base.metadata.create_all(bind=engine)

# In deployed environments, seed sample data once if the DB is empty so the
# hosted demo is immediately usable.
if settings.auto_seed:
    from .seed import seed_if_empty

    seed_if_empty()

app = FastAPI(
    title="Typeform Clone API",
    description="Backend for the Typeform builder + conversational respondent flow.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(forms.router)
app.include_router(questions.router)
app.include_router(responses.router)
app.include_router(public.router)


@app.get("/", tags=["health"])
def health():
    return {"status": "ok", "service": "typeform-clone-api"}
