# Admission SaaS — Agent Operating Guide

## Product
Build a global, multi-tenant B2B SaaS for small educational academies and independent course providers. It manages the admission inquiry-to-enrollment process. It is not a generic CRM and not a full school-management system.

## Core outcome
Help academies organize every inquiry, follow-up, and enrollment so staff can respond consistently and owners can see conversion performance. Never promise a specific increase in enrollments.

## Target customers
Small academies worldwide: academic tutoring, language schools, professional skills providers, independent course providers, and training centers. Do not assume Pakistan-only or IT-only positioning.

## MVP scope
Authentication; institute workspaces; strict server-side tenant isolation; courses; admission leads and pipeline; follow-up scheduling, assignment and completion; in-app notifications; dashboard and conversion/source/course analytics; CSV import/export; employee/member management and role controls.

## Backend architecture
Python 3.13+, FastAPI, SQLAlchemy 2, PostgreSQL, Alembic, Pydantic v2, uv. Use a modular monolith. Separate models, schemas and routers by feature.
All tenant-owned tables include institute_id. Every tenant-owned query and mutation must be scoped to the authenticated membership's institute_id. Never trust institute_id from a JSON body. Resolve workspace from authenticated membership and X-Institute-ID header.
Validate that referenced courses, leads and assigned users belong to the same institute. Owner/admin manage courses and memberships; staff work leads and follow-ups. Passwords use Argon2. Never log or return secrets or password hashes. Keep .env out of Git.

## API conventions
Prefix endpoints with /api/v1. Use Pydantic response schemas, pagination, UTC-aware timestamps, and explicit status validation. Return 404 for records outside the caller's workspace to avoid leaking cross-tenant existence.

## Quality gates
Add tests for business rules and cross-tenant access. Run uv run ruff check . and uv run pytest. Add Alembic migrations whenever models change. Never create tables at app startup. Never claim local testing if only CI ran. Inspect latest GitHub Actions before finishing.

## Development priorities
Finish backend MVP and tenant isolation, test locally against developer PostgreSQL, fix defects, then build a modern React/TypeScript frontend against documented API contracts. Do not start frontend until backend migrations, API contracts and core tests are stable.
