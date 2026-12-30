# Security and production launch gates

## Controls implemented in the current codebase

- Argon2 password hashing.
- Browser sessions use HttpOnly access cookies; the access token is no longer returned to browser JavaScript or stored in localStorage.
- Cookie-authenticated state-changing requests require a matching double-submit CSRF cookie/header.
- Exact allowed-origin checks reject untrusted browser origins on state-changing requests.
- CORS methods and request headers are explicitly allow-listed.
- Baseline response headers: nosniff, frame denial, strict referrer policy, restricted browser permissions, same-origin opener policy, and no-store.
- Production configuration rejects placeholder/short secrets and insecure cookies.
- New account passwords must be at least 12 characters.
- The Next.js frontend proxies /api/v1 through a same-origin rewrite, avoiding cross-site session cookies.
- Bearer-token authentication remains available for trusted API clients.
- Existing workspace/tenant authorization checks and cross-workspace tests remain in place.
- Lead CSV exports neutralize spreadsheet formula prefixes in untrusted cell values.
- `/health/ready` checks database connectivity and returns HTTP 503 when the database is unavailable.
- Optional Upstash Redis REST integration provides atomic shared rate-limit counters; hosted environments must configure it.

## Required production environment

Backend:
- DEBUG=false
- SECRET_KEY: unique cryptographically random value, at least 32 characters
- COOKIE_SECURE=true
- COOKIE_SAMESITE=lax
- DATABASE_URL: managed PostgreSQL connection string
- CORS_ORIGINS: JSON array containing the exact deployed frontend origin, plus any explicitly trusted API clients
- UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN: configure both to enable shared rate limits across serverless instances

Frontend:
- BACKEND_URL: backend origin, without a trailing slash
- NEXT_PUBLIC_API_URL=/api/v1

Never commit .env, .env.local, database credentials, API keys, or private tokens. Configure secrets directly in the hosting provider. Use HTTPS for every deployed environment.

## Remaining launch blockers

These are not represented as completed features and must be addressed before public customer data is accepted:

1. Configure the shared Upstash Redis rate limiter for login, registration, and CSV import before accepting public traffic. The code now supports atomic shared counters and fails closed if configured Redis is unavailable. Without both Upstash variables, only the per-process development fallback is used; those counters reset on restart and are not shared across serverless instances. Current limits: login (10/15 minutes), registration (5/hour), CSV imports (10/hour, 1 MB each).
2. Password reset and verified-email flows, including one-time, hashed, expiring reset tokens.
3. Session revocation / logout-all-devices. Access JWTs currently expire after 30 minutes but are not centrally revocable.
4. Database backups, restore drills, retention policy, and point-in-time recovery.
5. Error monitoring, uptime alerts, structured logs, and operational runbooks.
6. Audit trail for sensitive workspace/member/lead changes.
7. Data export/deletion workflows and a published privacy policy, terms, and data-processing terms appropriate to the launch markets.
8. Security review of every tenant-scoped query and every role-protected operation, plus automated end-to-end tests.
9. Dependency and container/image vulnerability scanning; pinned deployment actions and dependency update policy.
10. Abuse controls for CSV import and public endpoints, including request-size limits and spam protection.
11. Durable email delivery: a transactional outbox, retry policy, bounce handling, and delivery audit trail. Current Resend assignment notifications are best-effort only.

## Session migration note

Existing browsers that only have the old localStorage bearer token will need to sign in again after this update. The existing account and database records are not deleted. Workspace selection remains in localStorage; it is not an authentication credential.

## Deployment policy

Free tiers can be useful for previews and controlled testing, but do not describe a sleeping/free database or a non-commercial hosting tier as a reliable commercial production environment. Confirm the provider's current terms, backups, data residency, support, and billing limits before launch.
