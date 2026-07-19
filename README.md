# Typeform Clone

A functional clone of Typeform: build conversational forms with a drag-and-drop
builder, publish them via a shareable link, and collect responses through the
signature **one-question-at-a-time** experience — then view results and summary
statistics.

Built for the Scaler SDE Fullstack assignment.

- **Frontend:** Next.js (App Router) + TypeScript + Tailwind CSS + Framer Motion + dnd-kit
- **Backend:** Python + FastAPI + SQLAlchemy
- **Database:** SQLite

> **Live demo:** _add your deployed URL here after deploying_
> **API docs (Swagger):** `<backend-url>/docs`

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [Getting started (local)](#getting-started-local)
5. [Architecture overview](#architecture-overview)
6. [Database schema](#database-schema)
7. [API overview](#api-overview)
8. [Deployment](#deployment)
9. [Assumptions & notes](#assumptions--notes)

---

## Features

### Core

- **Form builder** — three-pane builder (question list · live preview · settings).
  - Eight question types: short text, long text, multiple choice, dropdown,
    email, number, yes/no, rating.
  - Add, inline-edit, **drag-and-drop reorder**, and delete questions.
  - Per-question **required** toggle and description/help text.
  - Choice editor for multiple-choice / dropdown; single or multi-select;
    configurable rating scale.
  - **Live preview** of each question exactly as the respondent sees it.
  - Autosave (debounced) with a save indicator.
- **Form management (CRUD)** — a Typeform-style workspace: left sidebar
  (workspace switcher, search, response quota), **List / Grid** view toggle, and
  a form list showing draft/published status, question count, and response /
  completed counts. Create, rename, duplicate, delete, and publish / unpublish
  (which generates the shareable public link). Search filters forms by title.
- **Respondent flow** — public, no-login, full-screen, one question at a time:
  - Smooth animated transitions between questions.
  - **Keyboard navigation** (Enter / ↓ to advance, ↑ to go back) and a progress bar.
  - **Client + server validation** (required, email format, numeric, rating range).
  - Auto-advance for single-select controls (yes/no, dropdown).
  - Submit stores the response and shows a customizable **thank-you screen**.
- **Results / responses** — per-form results with:
  - Summary tab: per-question breakdowns (bar charts for choice/rating/yes-no,
    averages for rating/number).
  - Responses tab: a table of submissions; click any row to view it in full.
  - All forms and responses **persist** in SQLite.
- **Typeform-like experience** — modals, inline editing, toast notifications,
  settings placeholders (thank-you screen is real; theme / logic jumps /
  integrations / team sharing are "Coming soon" placeholders).

### Bonus features included

- **Basic conditional branching / logic jumps** — single-select questions
  (yes/no, dropdown, single-choice) can route respondents to a later question or
  straight to the end based on their answer. Rules are configured per question in
  the builder and honoured (with back-navigation) in the respondent flow. The
  seeded feedback form demonstrates it: people who *would* recommend us skip
  straight to the end.
- **Dark mode** (system-independent toggle, everywhere).
- **CSV export** of responses.
- **Completion-rate tracking** — an in-progress response is recorded when a
  respondent starts, and marked completed on submit, so completion rate is real.

---

## Tech stack

| Layer     | Choice                        | Why                                                            |
| --------- | ----------------------------- | ------------------------------------------------------------- |
| Frontend  | Next.js 14 (App Router), TS   | Modern React, file-based routing, first-class TypeScript      |
| Styling   | Tailwind CSS                  | Fast, consistent, themeable utility styling                   |
| Animation | Framer Motion                 | The polished one-question-at-a-time transitions               |
| Drag/drop | dnd-kit                       | Accessible, lightweight sortable question list                |
| Backend   | FastAPI + SQLAlchemy 2.0      | Clean, typed, auto-documented REST API                        |
| Database  | SQLite                        | Zero-config relational storage; schema designed from scratch  |

---

## Project structure

```
Typeform_Clone/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app: CORS, table creation, routers
│   │   ├── config.py          # Env-driven settings (pydantic-settings)
│   │   ├── database.py        # Engine, session, declarative Base
│   │   ├── models.py          # SQLAlchemy models (the schema)
│   │   ├── schemas.py         # Pydantic request/response models (API contract)
│   │   ├── validation.py      # Server-side answer validation
│   │   ├── seed.py            # Sample data seeder (+ seed-if-empty)
│   │   └── routers/
│   │       ├── forms.py       # Form CRUD, duplicate, publish/unpublish
│   │       ├── questions.py   # Question add/edit/delete/reorder
│   │       ├── public.py      # Public form fetch + response submit (no auth)
│   │       └── responses.py   # Results, summary stats, CSV export
│   ├── requirements.txt
│   └── Procfile / runtime.txt
├── frontend/
│   └── src/
│       ├── app/               # Routes: dashboard, builder, results, public form
│       ├── components/        # builder/ · respondent/ · results/ · dashboard/ · ui/
│       └── lib/               # api client, types, question metadata, utils
├── render.yaml                # One-click backend deploy (Render)
└── README.md
```

---

## Getting started (local)

**Prerequisites:** Python 3.11+, Node.js 18+.

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
python -m app.seed          # seed sample forms + responses
uvicorn app.main:app --reload --port 8000
```

Backend runs at `http://localhost:8000` — interactive docs at
`http://localhost:8000/docs`.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local   # points NEXT_PUBLIC_API_URL at the backend
npm run dev
```

Frontend runs at `http://localhost:3000`.

Open `http://localhost:3000`, edit or create a form, publish it, and use the
"Share" link (`/f/<id>`) to fill it out.

---

## Architecture overview

**Two independent services** communicating over a REST/JSON API:

- The **FastAPI backend** owns all persistence and business rules. It is split
  into thin routers by concern (forms, questions, public, results). Models
  (SQLAlchemy) are kept separate from schemas (Pydantic) so the database layout
  and the wire format can evolve independently. Answer values are validated on
  the server on every submission — the client validation is purely for UX.

- The **Next.js frontend** is organized by feature area. A single typed API
  client (`src/lib/api.ts`) is the only place that talks to the backend, so
  components never build URLs or handle fetch boilerplate. The question-rendering
  logic lives in one shared component (`QuestionInput`) used by both the
  builder's live preview and the respondent runner, guaranteeing they never
  drift apart.

- **No respondent auth.** Published forms are fetched and submitted through
  `/api/public/*` endpoints that expose only published forms and never leak draft
  content. Creator auth is intentionally simplified (a single implicit creator),
  per the assignment.

---

## Database schema

```
 ┌──────────────┐        ┌──────────────┐
 │    forms     │ 1    N │  questions   │
 │──────────────│───────<│──────────────│
 │ id (PK)      │        │ id (PK)      │
 │ title        │        │ form_id (FK) │
 │ description  │        │ type         │
 │ status       │        │ title        │
 │ settings JSON│        │ description  │
 │ created_at   │        │ required     │
 │ updated_at   │        │ order        │
 │ published_at │        │ options JSON │
 └──────┬───────┘        └──────┬───────┘
        │ 1                     │ 1
        │                       │
        │ N                     │ N
 ┌──────┴───────┐        ┌──────┴───────┐
 │  responses   │ 1    N │   answers    │
 │──────────────│───────<│──────────────│
 │ id (PK)      │        │ id (PK)      │
 │ form_id (FK) │        │ response_id  │
 │ completed    │        │ question_id  │
 │ created_at   │        │ value  JSON  │
 │ submitted_at │        └──────────────┘
 └──────────────┘
```

**Design notes**

- **`forms`** — a form with `status` (`draft` | `published`). `settings` is a
  JSON bag for the thank-you screen and theme placeholder.
- **`questions`** — belong to a form, kept in explicit `order`. Type-specific
  configuration (choice list, `allow_multiple`, rating `max`) lives in the
  `options` JSON column, so all eight question types share one table without a
  sprawling set of nullable columns.
- **`responses`** — one respondent submission. `completed=false` marks an
  in-progress (partial) response, which powers the completion-rate stat.
- **`answers`** — one row per answered question. `value` is JSON so a single
  column holds text, numbers, booleans, or choice arrays (for multi-select).
- All relationships cascade on delete (deleting a form removes its questions,
  responses, and answers). IDs are UUID hex strings, so public form links don't
  leak sequential counts.

---

## API overview

Base URL: `http://localhost:8000`. Full interactive docs at `/docs`.

### Forms (creator)

| Method | Path                              | Description                          |
| ------ | --------------------------------- | ----------------------------------- |
| GET    | `/api/forms`                      | List forms + question/response counts |
| POST   | `/api/forms`                      | Create a form                       |
| GET    | `/api/forms/{id}`                 | Get a form with its questions       |
| PATCH  | `/api/forms/{id}`                 | Rename / update description & settings |
| DELETE | `/api/forms/{id}`                 | Delete a form (cascades)            |
| POST   | `/api/forms/{id}/duplicate`       | Deep-copy a form (as draft)         |
| POST   | `/api/forms/{id}/publish`         | Publish (requires ≥1 question)      |
| POST   | `/api/forms/{id}/unpublish`       | Revert to draft                     |

### Questions

| Method | Path                                    | Description               |
| ------ | --------------------------------------- | ------------------------- |
| POST   | `/api/forms/{id}/questions`             | Add a question            |
| PATCH  | `/api/questions/{id}`                   | Edit a question           |
| DELETE | `/api/questions/{id}`                   | Delete a question         |
| POST   | `/api/forms/{id}/questions/reorder`     | Persist drag-drop order   |

### Public (respondent — no auth)

| Method | Path                                       | Description                     |
| ------ | ------------------------------------------ | ------------------------------- |
| GET    | `/api/public/forms/{id}`                   | Fetch a published form          |
| POST   | `/api/public/forms/{id}/start`             | Begin a response (partial track) |
| POST   | `/api/public/forms/{id}/submit`            | Validate + store a submission   |

### Results

| Method | Path                                       | Description                   |
| ------ | ------------------------------------------ | ----------------------------- |
| GET    | `/api/forms/{id}/responses`                | List completed responses      |
| GET    | `/api/forms/{id}/responses/{rid}`          | View one response in full     |
| GET    | `/api/forms/{id}/stats`                    | Summary stats + completion rate |
| GET    | `/api/forms/{id}/responses.csv`            | Export responses as CSV       |

---

## Deployment

The frontend and backend deploy independently.

### Backend → Render (or Railway)

- This repo includes `render.yaml`. On Render, choose **New → Blueprint** and
  point it at the repo; it provisions the free web service with `AUTO_SEED=true`
  (so the demo always boots with sample forms + responses). The free tier's
  filesystem is ephemeral — live-collected responses reset on redeploy/cold
  start; add a paid persistent disk (see `render.yaml`) for permanent storage.
- Manual alternative: root directory `backend`, build `pip install -r
  requirements.txt`, start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
- After deploy, set `CORS_ORIGINS` to your frontend URL.

### Frontend → Vercel

- Import the repo on Vercel with **root directory `frontend`**.
- Set env var `NEXT_PUBLIC_API_URL` to your deployed backend URL.
- Deploy. (`npm run build` is the standard Next.js build.)

---

## Assumptions & notes

- **Creator authentication is simplified** — the app assumes a single implicit
  logged-in creator, as the assignment permits. All forms belong to that creator;
  there is no sign-up/login.
- **Respondent flow requires no auth** — anyone with a published form's link can
  fill it out.
- **SQLite** is used directly (no migration tool); tables are created on startup.
  A production system would add Alembic migrations and a managed database or a
  persistent disk for the SQLite file.
- **Placeholder sections** (theme customization, integrations / webhooks, team
  sharing, payment & file-upload question types) are shown as "Coming soon", as
  allowed. The thank-you screen setting and **basic branching** are fully
  functional; advanced multi-condition logic remains out of scope.
- **Auto-seed** only runs when the database is empty (guarded by `AUTO_SEED`),
  so restarting the hosted demo never wipes real submissions.
- **Validation** happens on both client (instant feedback) and server (source of
  truth); the server rejects invalid submissions with HTTP 422.
