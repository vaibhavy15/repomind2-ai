# RepoMind AI — Backend

FastAPI service: JWT auth, repository indexing, chat, and analytics. Runs and
passes its own smoke tests today with **zero external services** — Gemini and
ChromaDB are lazily imported and fall back to clearly-labeled demo behavior
when their dependencies or API keys aren't present, so you can boot the whole
stack before wiring up either one.

## Quickstart

```bash
cd backend
python -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                  # then edit as needed
uvicorn app.main:app --reload --port 8000
```

Visit `http://localhost:8000/docs` for interactive Swagger docs generated
from the actual route/schema definitions.

## What's real vs. what's stubbed

| Piece | Status |
|---|---|
| Signup / login / JWT issuance & verification | **Real.** bcrypt hashing, signed+expiring tokens, refresh flow. |
| Password validation, duplicate-email checks | **Real.** |
| ZIP upload → file walk → Python AST function/class counts | **Real.** Try it — upload any `.zip` of a small repo. |
| GitHub URL → `git clone` → same parsing | **Real** (needs network + optionally `GITHUB_TOKEN` for private repos). |
| Database models & relationships (Postgres/SQLite via SQLAlchemy) | **Real.** |
| Chat retrieval (ChromaDB) | **Stubbed.** Lazily imported; without `chromadb` installed, `query_similar_chunks` is skipped and the route degrades gracefully. |
| Chat generation (Gemini) | **Stubbed.** Without `GEMINI_API_KEY`, returns a clearly-labeled demo answer. Set the key and it calls the real API with no other code changes. |
| Security scanner, duplicate-code detection, doc-coverage scoring | **Not implemented.** `analytics.py` has a comment marking where a `quality_service.py` module should plug in. |

## Wiring up the real AI

1. `pip install chromadb google-genai` (already in `requirements.txt`, just uncommented for when you're ready).
2. Get a Gemini key at https://aistudio.google.com/apikey and set `GEMINI_API_KEY` in `.env`.
3. That's it — `gemini_service.py` and `embeddings_service.py` check for the key/package at call time, not at import time.

## Project layout

```
backend/
├── app/
│   ├── main.py                  # FastAPI app, CORS, router registration, table creation
│   ├── core/
│   │   ├── config.py             # Settings loaded from .env
│   │   └── security.py           # bcrypt hashing + JWT create/verify
│   ├── db/
│   │   ├── base.py               # SQLAlchemy declarative base
│   │   ├── session.py            # Engine + get_db() dependency
│   │   └── models.py             # User, Repository, RepoFile, Conversation, Message
│   ├── schemas/                  # Pydantic request/response models
│   │   ├── auth.py
│   │   ├── repo.py
│   │   └── chat.py
│   ├── api/
│   │   ├── deps.py               # get_current_user() — bearer token -> User
│   │   └── routes/
│   │       ├── auth.py           # /api/auth/{signup,login,refresh,me}
│   │       ├── repos.py          # /api/repos (connect, list, get, upload, delete)
│   │       ├── chat.py           # /api/repos/:id/chat/ask
│   │       └── analytics.py      # /api/repos/:id/analytics
│   └── services/
│       ├── repo_parser.py        # real: file walking, Python AST stats, git clone
│       ├── embeddings_service.py # stub: ChromaDB indexing + similarity search
│       └── gemini_service.py     # stub: Gemini call with demo-mode fallback
├── requirements.txt
├── .env.example
└── README.md
```

## API surface

All routes are prefixed with `/api`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/signup` | — | Create an account, returns tokens |
| POST | `/auth/login` | — | Returns tokens |
| POST | `/auth/refresh` | — | Exchange a refresh token for a new pair |
| GET | `/auth/me` | ✓ | Current user |
| POST | `/repos` | ✓ | Connect a repo from a GitHub URL (202, indexes in background) |
| POST | `/repos/upload` | ✓ | Connect a repo from a `.zip` (202, indexes in background) |
| GET | `/repos` | ✓ | List your repositories |
| GET | `/repos/{id}` | ✓ | Repo detail + status (`pending`/`indexing`/`indexed`/`failed`) |
| GET | `/repos/{id}/files` | ✓ | List indexed files |
| GET | `/repos/{id}/files/content?path=` | ✓ | Get one file's content (Explorer preview) |
| DELETE | `/repos/{id}` | ✓ | Delete a repo and its data |
| POST | `/repos/{id}/chat/ask` | ✓ | Ask a question, get an answer + cited files |
| GET | `/repos/{id}/chat/conversations` | ✓ | List a repo's conversations, most recent first |
| GET | `/repos/{id}/chat/conversations/{cid}/messages` | ✓ | Conversation history |
| GET | `/repos/{id}/analytics` | ✓ | File/function/class counts, language breakdown, scores |

## Connecting the frontend

**This is now wired up.** The frontend calls this API directly via
`frontend/js/api.js` — set `window.REPOMIND_API_BASE` before that script loads
if your backend isn't on `http://localhost:8000` (default assumed).

- Tokens are stored in `localStorage` (`repomind_tokens`, `repomind_user`) since this is a real multi-page site, not a single-page app — every page load is a full navigation, so session state needs to survive that.
- `api.js` auto-refreshes an expired access token once via `/auth/refresh`, and redirects to `login.html` if that fails.
- `app.js` calls `requireAuth()` on every logged-in page, so visiting `dashboard.html` etc. without a session bounces you to login.

What's real end-to-end today:
- Signup/login → dashboard repo list → connect (GitHub URL or ZIP) → **real** polling of indexing status → chat → **real** ask/answer (demo-mode text without a Gemini key) → conversation history → repository explorer with **real** file tree and file content → analytics with **real** file/function/class counts and language breakdown.

What's still a UI preview (backend has no endpoint for it yet, clearly labeled in the UI):
- Settings: password change, notifications, Gemini key storage, plan upgrade, account deletion.
- Profile: usage counters and recent activity feed.
- Architecture diagrams (no endpoint generates real dependency graphs yet — `services/graph_builder.py` exists but isn't wired to a route).
- Analytics: security findings, API endpoint table, and performance issues (no scanner service implemented — see the comment in `analytics.py`).

CORS defaults to `allow_origins=["*"]` with `allow_credentials=False` (safe since auth uses bearer tokens, not cookies) — fine for local dev, tighten `ALLOWED_ORIGINS` before deploying anywhere public.

## Known gaps (by design, for a first pass)

- No Alembic migrations — `Base.metadata.create_all()` runs on startup, fine for dev, not for schema evolution in production.
- No rate limiting on `/auth/login` (flagged by the mock security scanner in the frontend demo, appropriately).
- `security_score` is a placeholder constant; a real scanner (regex/AST rules for hardcoded secrets, SQL string formatting, etc.) isn't implemented yet.
- Background indexing uses FastAPI `BackgroundTasks`, which runs in-process — fine for a demo, but move to a real task queue (Celery/RQ/arq) before indexing anything at scale.
