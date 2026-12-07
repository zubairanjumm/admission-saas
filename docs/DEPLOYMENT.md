# Pilot deployment guide: Cloudflare + Cloud Run + Neon

This is a low-cost pilot architecture, not a claim of production-grade reliability.

- Frontend: Cloudflare Pages static export.
- API: Google Cloud Run running the existing FastAPI application.
- Database: Neon Postgres.
- Same-origin API proxy: Cloudflare Pages Function. It forwards /api/v1 requests and session cookies to the API, so browser JavaScript never receives the HttpOnly access token.

## Important cost and reliability notes

- Cloudflare Workers Free currently lists 100,000 requests/day and 10 ms CPU per invocation. Pages Functions run on the Workers platform, so stay within its limits.
- Google Cloud Run currently lists a request-based free tier of 2 million requests/month, 180,000 vCPU-seconds, and 360,000 GiB-seconds. A billing account is required and usage beyond free allowances can be charged. Set a low maximum instance count and billing alerts; alerts are not a hard spending cap.
- Neon Free currently lists 1 GB storage per project, 100 CU-hours/month, and 5 GB public network transfer. Compute scales to zero after inactivity; the free plan is suitable for an early pilot, not a substitute for a backup/restore plan.
- Confirm current regional eligibility and pricing before choosing a Cloud Run region. Network egress and region selection can affect cost and latency.
- Do not accept sensitive student records from paying customers until backups, restore tests, monitoring, rate limiting, and the remaining security gates in SECURITY.md are complete.

## 1. Create the Neon database

1. Create a Neon account and a Postgres project.
2. Choose a region near the intended Cloud Run region.
3. Copy the pooled connection string from Neon.
4. Change its scheme to SQLAlchemy's psycopg driver form: postgresql+psycopg://...
5. Keep the connection string private. Do not add it to GitHub.

Run migrations from the backend directory in PowerShell:

```powershell
$env:DATABASE_URL = Read-Host "Paste the Neon pooled DATABASE_URL"
uv run alembic upgrade head
Remove-Item Env:DATABASE_URL
```

Use the same pooled connection string when configuring Cloud Run.

## 2. Deploy the FastAPI API to Google Cloud Run

Prerequisites: Google Cloud account, a billing account, Google Cloud CLI, and a project with Cloud Run and Cloud Build enabled.

1. Install the Google Cloud CLI and run gcloud auth login.
2. Select the intended project with gcloud config set project YOUR_PROJECT_ID.
3. Create two Secret Manager secrets: admission-database-url and admission-secret-key. Store the Neon connection string and a newly generated random secret (at least 32 characters) in those secrets.
4. Grant the Cloud Run service identity permission to access those two secrets.
5. From the repository root, deploy the service:

```powershell
gcloud run deploy admission-api --source . --region asia-south1 --allow-unauthenticated --port 8080 --memory 512Mi --cpu 1 --min 0 --max 1
```

6. In the Cloud Run service's Variables & Secrets settings, add:
   - DEBUG=false
   - COOKIE_SECURE=true
   - COOKIE_SAMESITE=lax
   - ACCESS_TOKEN_EXPIRE_MINUTES=30
   - DATABASE_URL from Secret Manager secret admission-database-url
   - SECRET_KEY from Secret Manager secret admission-secret-key
   - CORS_ORIGINS as a JSON array containing the final Cloudflare Pages origin, for example ["https://your-project.pages.dev"].
7. Verify the Cloud Run URL plus /health returns {"status":"ok"}.

The app must have migrations applied before using the database-backed features. Do not expose a real database or secret in logs, screenshots, or chat.

## 3. Deploy the frontend to Cloudflare Pages

1. In Cloudflare, create a Pages project connected to this repository.
2. Set the project root directory to frontend.
3. Set build command to npm install && npm run build.
4. Set build output directory to out.
5. Set Node.js version to 22.
6. Add the Pages Function variable API_ORIGIN with the Cloud Run API origin, e.g. https://admission-api-xxxxx-uc.a.run.app (no trailing slash).
7. Deploy and note the Pages origin, e.g. https://your-project.pages.dev.
8. Add that exact origin to Cloud Run's CORS_ORIGINS JSON array and redeploy the API.
9. Test registration, login, refresh, logout, lead creation, and follow-up creation through the Pages domain. Confirm the access cookie is HttpOnly and Secure.

The repository includes frontend/functions/api/v1/[[path]].ts, which proxies API calls and forwards cookies. Do not expose the backend access token as a NEXT_PUBLIC_ variable.

## 4. Production gates before real customer data

Complete every item in SECURITY.md, especially shared rate limiting, password recovery/email verification, database backups and restore tests, monitoring, and privacy/legal documents. Keep the first pilot small and use synthetic data until those gates are complete.

## Official references

- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- OpenNext/Cloudflare deployment guide: https://opennext.js.org/cloudflare/get-started
- Cloud Run pricing and free tier: https://cloud.google.com/run/pricing
- Neon free plan limits: https://neon.com/docs/introduction/pro-plan
