# Vercel + Neon deployment

This repository uses two Vercel projects connected to one GitHub repository:

- Frontend project: Next.js, Root Directory `frontend`.
- Backend project: FastAPI, Root Directory `.` (repository root).
- Database: Neon PostgreSQL.
- Optional shared rate limiting: Upstash Redis.
- Transactional email: Resend.
- Scheduled follow-up reminders: Vercel daily Cron Job.

Use Vercel Hobby for personal previews and controlled non-commercial testing only. Upgrade to a commercial plan before accepting payments or operating Classpath as a business. Check current provider terms and limits before launch.

## 1. Create the Neon database

1. Create a Neon PostgreSQL project.
2. Copy the pooled connection string.
3. Convert the scheme to `postgresql+psycopg://` for SQLAlchemy.
4. Keep the connection string private.

Run migrations from the repository root:

```powershell
$env:DATABASE_URL = Read-Host "Paste the Neon pooled DATABASE_URL"
uv run alembic upgrade head
Remove-Item Env:DATABASE_URL
```

Do not commit the connection string or paste it into chat.

## 2. Deploy the FastAPI backend

1. Import this GitHub repository as a new Vercel project.
2. Set Root Directory to the repository root (`.`).
3. Vercel should detect FastAPI from `pyproject.toml` and the app entrypoint at `app/main.py`.
4. Configure these environment variables for Preview and Production as appropriate:

- `DATABASE_URL`: Neon pooled PostgreSQL URL using `postgresql+psycopg://`.
- `SECRET_KEY`: unique random secret with at least 32 characters.
- `DEBUG=false`.
- `COOKIE_SECURE=true`.
- `COOKIE_SAMESITE=lax`.
- `CORS_ORIGINS`: JSON array containing the exact frontend origin, for example `["https://your-frontend.vercel.app"]`.
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`: configure both to enable shared rate limiting across serverless instances.
- `RESEND_API_KEY` and `EMAIL_FROM`: required for assignment and scheduled reminder emails.
- `CRON_SECRET`: a unique random secret (at least 32 characters) used only by the protected scheduled-reminder endpoint. Vercel sends it as a Bearer token.

5. Deploy and verify `/health` and `/health/ready`. The readiness endpoint must return HTTP 200 only when the database is reachable.

## 3. Deploy the Next.js frontend

1. Import the same GitHub repository as a second Vercel project.
2. Set Root Directory to `frontend`.
3. Keep the Next.js framework preset.
4. Set `BACKEND_URL` to the backend deployment origin, without a trailing slash, for example `https://your-backend.vercel.app`.
5. Deploy the frontend.

The Next.js rewrite in `frontend/next.config.ts` proxies browser requests from `/api/v1/*` to the backend. The browser should use the frontend origin, not call the backend directly.

## 4. Verify the complete application

Use a fresh test account and verify:

1. Registration creates a user and workspace.
2. Login survives a page refresh.
3. Logout clears the session.
4. A user cannot read or modify another workspace's leads, courses, follow-ups, or notifications.
5. CSV import and export work, including formula-safe export.
6. Assignment email delivery works after Resend is configured.
7. The protected `/cron/followup-reminders` endpoint rejects requests without `CRON_SECRET`.
8. The daily Vercel schedule sends one reminder within 24 hours of a follow-up's due time and one reminder if it becomes overdue; successful deliveries are recorded to prevent repeats. The schedule runs daily at 09:00 Pakistan time (04:00 UTC).
9. Rate limits are shared across backend instances after Upstash is configured.
10. `/health/ready` reports database availability correctly.

Do not use real student records during initial testing.

## 5. Before commercial launch

- Upgrade Vercel to a plan that permits commercial use.
- Configure Upstash shared rate limiting; the in-memory fallback is for local development only.
- Configure error monitoring, uptime alerts, and transactional email.
- Verify database backup and restore procedures independently of the free database tier.
- Complete password recovery and verified-email workflows.
- Review privacy policy, terms, data deletion/export, and data-processing requirements for launch markets.
- Complete tenant-isolation and end-to-end tests.

Free tiers are useful for development and controlled validation, but do not treat them as a substitute for verified backups, reliable operations, or commercial hosting.
