# Admission SaaS

A global, multi-tenant admission lead management platform for small educational academies and independent course providers. The product focuses on the inquiry-to-enrollment workflow; it is not a generic CRM or a full school-management system.

## Technology

- Python 3.13+
- FastAPI and Pydantic
- PostgreSQL and SQLAlchemy 2
- Alembic migrations
- uv for dependency and environment management
- PyJWT and Argon2 password hashing
- pytest and Ruff

## Local setup

Run commands from the backend directory:

```powershell
uv sync
```

Configure backend/.env using .env.example as a template. Never commit .env or real secrets.

Apply database migrations:

```powershell
uv run alembic upgrade head
```

Start the API:

```powershell
uv run uvicorn app.main:app --reload
```

- API: http://127.0.0.1:8000
- Interactive API docs: http://127.0.0.1:8000/docs
- Liveness check: http://127.0.0.1:8000/health
- Database readiness: http://127.0.0.1:8000/health/ready

## Authentication

- POST /api/v1/auth/register
- POST /api/v1/auth/login
- GET /api/v1/auth/me

Registration creates a user, an institute workspace, and an owner membership. Passwords are stored as Argon2 hashes. Browser login creates an HttpOnly session cookie; the access token is not returned to JavaScript.

## Workspace and tenant isolation

Every institute-scoped request requires:
- Authorization: Bearer ACCESS_TOKEN
- X-Institute-ID: the institute UUID from GET /api/v1/institutes

The API verifies membership on the server. Every course, lead, follow-up and notification query is scoped to the selected institute. Never rely on frontend filtering for access control.

Workspace endpoints:
- GET /api/v1/institutes
- GET /api/v1/institutes/current
- PATCH /api/v1/institutes/current
- GET /api/v1/institutes/current/members
- POST /api/v1/institutes/current/members
- PATCH /api/v1/institutes/current/members/{user_id}
- DELETE /api/v1/institutes/current/members/{user_id}

Only existing active user accounts can currently be added to a workspace. Email invitations are not implemented yet. The owner cannot be removed or demoted through these endpoints.

## Courses

- GET /api/v1/courses
- POST /api/v1/courses (owner/admin)
- GET /api/v1/courses/{course_id}
- PATCH /api/v1/courses/{course_id} (owner/admin)
- DELETE /api/v1/courses/{course_id} (archives; owner/admin)

## Admission leads

Pipeline statuses: new, contacted, interested, follow_up, registered, lost.

- GET /api/v1/leads (supports status, search, limit and offset)
- POST /api/v1/leads
- GET /api/v1/leads/{lead_id}
- PATCH /api/v1/leads/{lead_id}
- DELETE /api/v1/leads/{lead_id}
- GET /api/v1/leads/export/csv
- POST /api/v1/leads/import/csv (send raw CSV text as text/plain)

Course and assigned staff references are checked against the current workspace.

## Follow-ups

- GET /api/v1/followups (supports completed, overdue_only, limit and offset)
- POST /api/v1/followups
- PATCH /api/v1/followups/{followup_id}

Follow-ups are linked to a lead and assigned to an existing workspace member.

## Notifications

- GET /api/v1/notifications
- PATCH /api/v1/notifications/{notification_id}/read

Notifications are scoped to the current user and workspace. Optional Resend emails can notify staff when leads or follow-ups are assigned; password recovery and scheduled email reminders are still future work.

## Analytics

- GET /api/v1/analytics/summary
- GET /api/v1/analytics/lead-sources
- GET /api/v1/analytics/course-demand

The conversion rate is registered leads divided by all leads, expressed as a percentage.

## Quality checks

```powershell
uv run ruff check .
uv run pytest
```

## Current MVP boundaries

Included: authentication, workspaces, roles, courses, leads, pipeline, follow-up scheduling, in-app notifications, CSV import/export, dashboard summary and basic analytics.

Not yet included: email invitations, email reminders, password reset, audit log, bulk employee import, external messaging integrations, billing/subscriptions, advanced automation, and production deployment hardening.

See AGENTS.md for the product brief, architectural constraints and development rules.


## Frontend

The Next.js frontend lives in `frontend/`.

Requirements: Node.js 20.9 or newer (Node.js 22 LTS recommended).

PowerShell setup:

```powershell
cd frontend
Copy-Item .env.example .env.local
npm install
npm run dev
```

The frontend runs at http://localhost:3000. The backend must be running at http://127.0.0.1:8000.

Set `BACKEND_URL` in `frontend/.env.local` to the backend origin (local default: `http://127.0.0.1:8000`). Browser API calls use the same-origin `/api/v1` rewrite so session cookies are not exposed to JavaScript.

For a deployed frontend, set the backend `CORS_ORIGINS` environment variable to a JSON array containing the exact frontend origin, for example `["https://your-domain.example"]`. Keep `DEBUG=false` in deployed environments.

Frontend quality checks:

```powershell
npm run typecheck
npm run build
```

The current frontend includes account registration/login, a workspace dashboard, leads, courses, follow-ups, analytics, team, notifications and basic workspace settings. Team members must already have accounts; email invitations are not implemented yet.

Browser authentication now uses HttpOnly session cookies (not localStorage), CSRF validation for cookie-authenticated mutations, strict origin checks, and baseline security headers. The Next.js rewrite provides the deployed same-origin API proxy. Production still requires a unique secret, HTTPS cookies, exact production origins, configured shared rate limiting, verified email/password recovery, backups, monitoring, and a reviewed deployment configuration.


## Production readiness and integrations

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the Vercel/Neon deployment setup. See [docs/SECURITY.md](docs/SECURITY.md) for the security controls now in place and the remaining production launch gates. See [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md) for the email and messaging integration sequence. See [docs/CUSTOMER-VALIDATION.md](docs/CUSTOMER-VALIDATION.md) for competitor research and the customer discovery plan.
