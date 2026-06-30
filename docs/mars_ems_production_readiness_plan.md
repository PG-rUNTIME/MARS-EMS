# MARS EMS Production-Readiness Review And Mock Removal Plan

## How To Call This Back

Ask Codex:

`Bring back the MARS EMS Production-Readiness Review And Mock Removal Plan and implement it.`

Short version:

`Implement the MARS EMS mock removal and production-readiness plan.`

## Summary

The app is a real FastAPI + Postgres + Redis backend with a React/Vite frontend, but it is currently mixed with demo/static frontend modules and incomplete production data setup. The recommended path is: keep the operational MARS platform first, centralize all realistic synthetic data in the database, remove frontend mock fallbacks from operational modules, and deploy as one Docker Compose platform with Postgres, Redis, backend, and nginx-served frontend.

Current audit highlights:

- Real/working: auth/JWT, incidents, ambulances, crews, hospitals, medical aids, documents, inventory APIs, claims APIs, dashboard stats, AI insights metrics, Redis caching, Docker backend stack.
- Mock/static: `mockData.ts`, local event service, audit logs, platform billing/admin SaaS screens, several dashboard cards, map fallbacks, dev-only inventory fallbacks, demo login helpers.
- Broken/risky: `deploy.sh` calls Alembic but no Alembic config exists; inventory/claims SQL migrations are empty; seed data is still demo-password/demo-story based; some frontend services call endpoints that do not exist; no meaningful automated tests exist.
- AI: incorporated through `/api/v1/insights/*`; DB metrics work, Claude narrative requires `ANTHROPIC_API_KEY`.

## Key Changes

- Create one production data boundary:
  - Replace scattered frontend mocks with backend-backed API services for operational modules.
  - Keep synthetic realism in backend seed scripts only, never in UI components.
  - Add a single `synthetic_seed.py` or `seed_realistic.py` that populates Zimbabwe EMS-like users, crews, ambulances, incidents, PCRs, claims, hospitals, bases, inventory, batches, transfer requests, documents metadata, and insight-ready activity.
- Fix database setup:
  - Make `mars-ems-db` reproducible through Docker Compose Postgres.
  - Replace empty migration files with real schema migrations or convert fully to Alembic; choose one migration system only.
  - Make `init_db.py` run migrations idempotently, seed reference data, then optionally seed realistic synthetic operational data.
- Strip operational mocks:
  - Remove direct operational imports from `frontend/src/app/utils/mockData.ts`.
  - Replace `events.ts` local store with real backend event endpoints or temporarily hide Events behind "not implemented" if backend events are deferred.
  - Remove dev mock fallbacks in base, ambulance, jump-bag inventory once synthetic stock data exists.
  - Convert dashboard/map/dispatch/driver/claims/documents screens to API-only data.
- Keep out of first phase:
  - Full platform organizations, tenant billing, platform audit logs, tenant relationships, and SaaS settings backend. Leave those as clearly marked "platform admin preview" or route-hide them for production operational users.

## Dependencies And Module Handling

- Backend dependencies:
  - FastAPI owns APIs; SQLAlchemy models own DB state; Redis supports insights cache and alert loops; external integrations are Health263, B2Field/Navixy, SMS/email, Anthropic.
  - Best handling: dependency-inject DB/session/current user through FastAPI dependencies, keep integration clients behind service modules, and require env vars only for enabled integrations.
- Frontend dependencies:
  - React modules depend on service files, not directly on mock data.
  - Best handling: each feature module calls one typed service layer; service layer calls `api.ts`; shared domain types move from `mockData.ts` into `types/` or generated OpenAPI types.
- Cross-module dependencies:
  - Dispatch depends on incidents, ambulances, crews, hospitals, medical aids.
  - Driver depends on assigned incidents, status flow, PCR, handover, inventory usage.
  - Inventory depends on bases, ambulances, jump bags, batches, transfer requests, alerts.
  - Claims depends on incidents, documents, medical aid providers, Health263 integration.
  - Insights depends on incidents, claims, inventory, Redis, and optional Claude.

## Test Plan

- Existing verification:
  - Frontend `npm run type-check` passes.
  - Backend broad compile check did not finish in a useful time window and was terminated; use targeted tests instead.
- Add backend smoke tests:
  - Auth login for each seeded role.
  - CRUD/list flows for incidents, ambulances, crews, inventory, claims, documents metadata, bases.
  - Insights endpoints return metrics with no Claude key and narrative with Claude key.
  - Tenant filtering prevents cross-tenant reads.
- Add frontend checks:
  - Type-check and build.
  - Login and role-home routing for dispatcher, driver, inventory, claims, admin.
  - No operational module imports `mockData.ts`.
  - API empty/failure states render cleanly without reverting to fake rows.
- Add deployment smoke:
  - `docker compose up --build`.
  - Run DB init/seed.
  - Verify `/health`, `/docs`, frontend root, login, dispatch dashboard, incidents, inventory, claims, insights.

## Assumptions

- Deployment target is Docker Compose first.
- Synthetic realistic data is acceptable for production-feel demos, but it must be centrally seeded into Postgres and not hardcoded in frontend components.
- First cleanup focuses on operational MARS modules; platform-admin SaaS/billing screens are deferred or visibly marked as preview.
- Existing uncommitted/untracked files are treated as user work and must not be reverted.
