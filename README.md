# Admission SaaS

A multi-tenant admission lead management platform for small educational academies worldwide.

## Backend

- Python 3.13+
- FastAPI
- PostgreSQL
- SQLAlchemy 2
- Alembic
- uv

## Local setup

Run these commands from the `backend` directory:

```powershell
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload
```

Configure the environment variables in `.env`. Never commit `.env` or production secrets.

API documentation is available at `http://127.0.0.1:8000/docs`.

## Authentication

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`

Registration creates a user, an institute workspace, and an owner membership.

## Institute workspaces

All institute-scoped requests require a valid bearer token and an `X-Institute-ID` header.

- `GET /api/v1/institutes` — list workspaces the authenticated user belongs to.
- `GET /api/v1/institutes/current` — read the selected workspace.
- `PATCH /api/v1/institutes/current` — rename the selected workspace (owner/admin).\n- `GET /api/v1/institutes/current/members` — list members of the selected workspace.

The backend verifies that the authenticated user is a member of the requested institute. Never rely on frontend filtering for tenant isolation.

## Development

```powershell
uv run pytest
uv run ruff check .
```
