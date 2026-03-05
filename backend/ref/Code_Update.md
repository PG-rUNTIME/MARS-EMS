You are the principal engineer on MARS EMS — Zimbabwe's national ambulance
dispatch platform. A full architectural assessment has already been completed.
This prompt gives you everything you need to continue building the system
correctly from day one.

---

## 1. WHAT THIS PROJECT IS

MARS EMS is a multi-tenant, real-time ambulance dispatch and operations platform.

- Operator: MARS (Medical Air Rescue Services), Zimbabwe
- Built by: Cassava AI
- Goal: 95% paperless EMS operations (dispatch, claims, inventory, documents)
- Users: dispatchers, ambulance crews (drivers/paramedics), claims officers,
  inventory officers, platform admins, base admins
- Stack: FastAPI + PostgreSQL + React 18 + TypeScript + Docker + nginx

---

## 2. FULL STACK AT A GLANCE

Backend  (./backend/)
  app/main.py               — FastAPI app, lifespan, router registration
  app/config.py             — Pydantic Settings (env-driven config)
  app/database.py           — SQLAlchemy async engine, session factory
  app/core/security.py      — JWT create/decode, bcrypt helpers
  app/core/dependencies.py  — get_current_user, require_roles, RequireAny/Dispatcher/etc.
  app/models/               — SQLAlchemy ORM models (user, incident, ambulance, crew, etc.)
  app/schemas/              — Pydantic request/response schemas
  app/api/v1/               — FastAPI routers (auth, incidents, ambulances, crews, hospitals)
  app/services/             — Business logic (escalation_service.py)
  app/integrations/         — External API clients (b2field.py GPS, sms_gateway.py Infobip)
  migrations/versions/      — Raw SQL migration files (001–006)
  scripts/seed_data.py      — Demo data seeder (dev only)
  .env                      — Secrets (see CRITICAL items below)

Frontend (./frontend/src/app/)
  App.tsx                   — React Router v6 lazy routes, ProtectedRoute guards
  contexts/RoleContext.tsx  — Auth state, PERMISSIONS matrix, login/logout
  contexts/AppStateContext.tsx — Global state: incidents (real API), inventory (MOCK)
  services/api.ts           — fetch() wrappers: apiGet/apiPost/apiPut/apiDelete
  services/auth.ts          — login, logout (localStorage only — no backend call)
  services/incidents.ts     — Real API calls
  services/ambulances.ts    — Real API calls  
  services/crews.ts         — Real API calls
  services/claims.ts        — ⚠ PURE IN-MEMORY MOCK — no backend calls
  services/inventory.ts     — ⚠ PURE IN-MEMORY MOCK — no backend calls
  types/index.ts            — Shared TypeScript types
  utils/mockData.ts         — Mock data + type definitions (1142 lines)

Infrastructure
  docker-compose.yml        — postgres, redis, backend, nginx
  nginx/nginx.conf          — Reverse proxy (currently HTTP only)
  backend/requirements.txt  — Python deps

---

## 3. CRITICAL SECURITY ISSUES — FIX THESE BEFORE ANYTHING ELSE

These are active vulnerabilities. Address them in order.

### SEC-1 [IMMEDIATE]: Revoke the committed GPS token
File: backend/.env
The value B2FIELD_SESSION_HASH=Edd48b10c55d0cfee9a49f39c8c7bbdf is a live
Navixy GPS session token committed to the repository. It must be revoked in
the B2Field/Navixy console immediately, then regenerated and stored only as
an environment variable (never committed).

### SEC-2: Add .env to .gitignore
Create backend/.env.example with placeholder values and add backend/.env to
.gitignore. The .env file must never be committed.

### SEC-3: Enforce strong SECRET_KEY
File: backend/app/config.py
The default value "change-me-use-openssl-rand-hex-32" is hardcoded.
Fix: Remove the default entirely. Add a Pydantic validator that raises
ValueError if the key is absent, under 32 chars, or contains 'change'/'secret'.
Generate with: openssl rand -hex 32

### SEC-4: Add tenant_id filter to ALL GET list endpoints
Files: backend/app/api/v1/incidents.py, ambulances.py, crews.py
Every list endpoint returns ALL rows from all tenants. Add:
  .where(Model.tenant_id == current_user.tenant_id)
to every SELECT query in these files.

### SEC-5: Apply proper RBAC guards to all mutating endpoints
File: backend/app/api/v1/incidents.py, ambulances.py, crews.py
Currently every endpoint uses `Depends(RequireAny)` which only checks "is
authenticated". Replace with:
  POST/PATCH dispatch, status changes → RequireDispatcher
  POST pcr, handover → RequireDriver
  DELETE, admin actions → RequireAdmin
RequireDispatcher and RequireAdmin are already defined in dependencies.py —
they just aren't being used.

### SEC-6: Fix role name format mismatch (BREAKS 2 ROLES COMPLETELY)
The database stores roles as: platform_admin, claims_supervisor (underscore)
The frontend RoleContext.tsx defines: 'platform-admin', 'claims-supervisor' (hyphen)
Because the JWT contains the DB value (underscore), platform_admin and 
claims_supervisor users are redirected to /unauthorized immediately after login.
Fix: Update frontend/src/app/contexts/RoleContext.tsx to use underscore notation.
Update the UserRole type, PERMISSIONS map keys, and roleHomeMap in App.tsx.

---

## 4. CRITICAL BUGS — FIX AFTER SECURITY

### BUG-1: Escalation SMS never sends (silent failure)
File: backend/app/services/escalation_service.py, lines 41-52
The function _find_supervisor_phones() has a `pass` statement as the entire
loop body. It ALWAYS returns []. SMS escalations never fire for any incident.
Fix: Implement the loop body to collect user.phone_number from the DB result.
Also: Add phone_number = Column(String(20), nullable=True) to the User model
(backend/app/models/user.py) and add a migration.

### BUG-2: Timezone corruption in escalation timing
File: backend/app/services/escalation_service.py, line ~132
  incident.created_at.replace(tzinfo=timezone.utc)   ← WRONG
  incident.created_at.astimezone(timezone.utc)        ← CORRECT
Using .replace() on an already-timezone-aware TIMESTAMPTZ corrupts the value.
In Zimbabwe (UTC+2) this causes a consistent 2-hour error in escalation timing.

### BUG-3: Incident ID race condition
File: backend/app/api/v1/incidents.py
ID is generated with SELECT MAX(id) — two concurrent inserts will get the same
MAX and one will fail with a unique constraint violation.
Fix: Create a PostgreSQL sequence and use SELECT nextval('incident_id_seq').

### BUG-4: No JWT logout / token revocation
File: backend/app/api/v1/auth.py (missing endpoint)
       frontend/src/app/services/auth.ts (logout only clears localStorage)
Redis is already in docker-compose but never connected in application code.
Fix: Connect Redis in app startup. Add POST /api/v1/auth/logout that blocklists
the token JTI in Redis with TTL = remaining token lifetime.

### BUG-5: Crew ID collision risk
File: backend/app/api/v1/crews.py
  f"U{str(uuid.uuid4().int)[:6]}"  ← only 1M possibilities, no uniqueness guarantee
Fix: Use a PostgreSQL sequence like incident IDs.

### BUG-6: Hardcoded tenant fallback
File: backend/app/api/v1/crews.py
  tenant_id=getattr(current_user, "tenant_id", "MARS-001")
If tenant_id is None, crew is silently assigned to MARS-001.
Fix: Raise 400 if current_user.tenant_id is None.

---

## 5. INFRASTRUCTURE FIXES

### INFRA-1: Enable TLS in nginx
File: nginx/nginx.conf
Currently listen 80 only. Patient data and JWTs travel in cleartext.
Add listen 443 ssl with cert paths, HTTP→HTTPS redirect, and HSTS header.
Also add: X-Frame-Options DENY, X-Content-Type-Options nosniff.

### INFRA-2: Remove exposed database ports
File: docker-compose.yml
Remove: postgres ports: ["5432:5432"] and redis ports: ["6379:6379"]
These services should only be reachable on the internal Docker network.

### INFRA-3: Remove --reload from production Docker command
File: docker-compose.yml
  command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload  ← DEV
  Fix:     uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4

### INFRA-4: Block /docs in nginx production config
File: nginx/nginx.conf
Add: location ~ ^/(docs|openapi.json|redoc) { deny all; return 403; }
The full Swagger UI is currently publicly accessible without authentication.

---

## 6. MISSING BACKENDS — BUILD IN THIS ORDER

These frontend modules are PURE MOCKS with no backend. The frontend services
already have the right function signatures — just replace mock logic with real
API calls once the backends exist.

Priority 1 — User Management (needed for everything else)
  Build: POST/GET/PUT/DELETE /api/v1/users
  Router: backend/app/api/v1/users.py (create this file)
  The Users.tsx admin UI already exists; it just has no backend.

Priority 2 — Claims Module
  Frontend mock: frontend/src/app/services/claims.ts (line 7: let claimsStore = [...mockClaims])
  Build: /api/v1/claims with CRUD + status workflow + validation
  Tables needed: claims, claim_lines, invoices, payments
  Key requirement: When POST /api/v1/incidents/{id}/pcr is called and status
  becomes "completed", automatically create a draft claim record.

Priority 3 — Inventory Module
  Frontend mock: frontend/src/app/services/inventory.ts (all in-memory)
  Build: /api/v1/inventory with items, batches, stock levels, transactions
  Tables needed: inventory_items, inventory_batches, inventory_transactions,
                 ambulance_inventory
  Key requirement: logUsage() in AppStateContext must persist to the backend.

Priority 4 — Events Module
  Frontend mock: utils/mockData.ts lines 1049-1141 (5 hardcoded events)
  Build: /api/v1/events with CRUD + crew/ambulance assignment
  The Events.tsx and DriverEventsList components already exist.

Priority 5 — Audit Logs
  Build: audit_log table + middleware that writes to it on every state-changing request
  Expose: GET /api/v1/audit (admin/platform_admin only)
  This is a compliance requirement — every action must be traceable.

Priority 6 — Ambulance CRUD
  Currently only GET (list) and PUT /{id}/status exist.
  Build: POST (enroll), PUT /{id} (edit), DELETE /{id} (soft delete/dispose)
  The UI dialogs (EnrollAmbulanceDialog, EditAmbulanceDialog, etc.) already exist.

---

## 7. ESTABLISHED CODE PATTERNS — FOLLOW THESE

When adding new code, match the existing patterns exactly:

### Backend route pattern:
```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.dependencies import RequireDispatcher, get_db
from app.models.incident import Incident

router = APIRouter(prefix="/things", tags=["things"])

@router.get("/", response_model=list[ThingResponse])
async def list_things(
    current_user: User = Depends(RequireAny),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Thing)
        .where(Thing.tenant_id == current_user.tenant_id)  # ALWAYS filter by tenant
        .where(Thing.deleted_at.is_(None))                  # ALWAYS exclude soft-deleted
        .order_by(Thing.created_at.desc())
        .limit(200)
    )
    return result.scalars().all()
```

### Backend model pattern (every table must have these columns):
```python
class Thing(Base):
    __tablename__ = "things"
    id          = Column(String(20), primary_key=True)
    tenant_id   = Column(String(50), nullable=False, index=True)
    created_at  = Column(TIMESTAMP(timezone=True), server_default=func.now())
    updated_at  = Column(TIMESTAMP(timezone=True), onupdate=func.now())
    created_by  = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    updated_by  = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    deleted_at  = Column(TIMESTAMP(timezone=True), nullable=True)  # soft delete
```

### API response format (always use this shape):
```python
# All responses should wrap in:
{"success": True, "data": {...}, "message": "...", "timestamp": "..."}
# Errors:
{"success": False, "error": {"code": "VALIDATION_ERROR", "message": "...", "details": {...}}}
```

### Frontend service pattern (how to replace a mock):
```typescript
// BEFORE (mock):
export async function getClaims(): Promise<Claim[]> {
  return [...claimsStore];
}

// AFTER (real):
export async function getClaims(): Promise<Claim[]> {
  return apiGet<Claim[]>('/claims');
}
```

### Migration file pattern:
```sql
-- migrations/versions/007_your_feature.sql
-- Description: What this migration does
-- Author: Your name
-- Date: YYYY-MM-DD

BEGIN;

CREATE TABLE things (
    id          VARCHAR(20) PRIMARY KEY,
    tenant_id   VARCHAR(50) NOT NULL,
    -- your columns here
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ,
    created_by  UUID REFERENCES users(id),
    deleted_at  TIMESTAMPTZ
);

CREATE INDEX idx_things_tenant ON things(tenant_id);
CREATE INDEX idx_things_created ON things(created_at DESC);

COMMIT;
```

---

## 8. DATABASE — CURRENT STATE

Migrations applied (run in order):
  001_initial_schema.sql  — users, ambulances, incidents (core tables)
  002_phase2_schema.sql   — additional incident fields, assignments
  003_ambulance_tracker_mapping.sql — ambulance → Navixy tracker ID mapping
  004_handover_column.sql — adds handover JSONB column to incidents
  005_escalation.sql      — escalations table
  006_hospitals.sql       — hospitals table

Next migration should be: 007_...sql

Key schema facts:
- incidents.patient_care_report is JSONB (no schema enforcement — add Pydantic validation)
- incidents.crew is ARRAY(String) — stores crew member IDs
- incidents.timeline is JSONB array — append-only event log
- users.tenant_id is nullable String(50) — fix: make NOT NULL for new users
- No phone_number field on users (needed for escalation SMS — add it)
- No audit_log table exists yet

---

## 9. EXTERNAL INTEGRATIONS

### B2Field / Navixy GPS
File: backend/app/integrations/b2field.py
Two-step auth: GET /tracker/list (B2Field endpoint) then GET /tracker/get_states
The B2FIELD_SESSION_HASH in .env is the session token — it expires and needs
manual re-authentication (no auto-refresh implemented).
Stub mode: if B2FIELD_SESSION_HASH is empty, returns static stub coordinates.
IMPORTANT: get_tracker_history() is implemented in b2field.py but no API
endpoint exposes it. Build GET /api/v1/ambulances/{id}/history.

### Infobip SMS
File: backend/app/integrations/sms_gateway.py
Falls back to logging if INFOBIP_API_KEY or INFOBIP_BASE_URL are not set.
Used for crew dispatch notifications and (broken) escalation alerts.
No retry logic — add exponential backoff for failed SMS sends.

### Health263 / Ecosure
NOT YET IMPLEMENTED. Patient membership is a free-text field.
Future: build app/integrations/health263.py and app/integrations/ecosure.py
for real-time coverage verification at incident creation time.

---

## 10. FRONTEND — ROLE PERMISSION MAP

After fixing the hyphen→underscore issue (SEC-6), the permissions are:

platform_admin:    all modules (platform-dashboard, organizations, etc.)
admin:             dispatch, ambulances, crews, inventory, documents, reports, users, bases
dispatcher:        dispatch, incidents, ambulances, crews, events, hospitals
driver:            driver-assigned-incidents, driver-events, driver-pcr
claims:            claims, incidents (read-only)
claims_supervisor: claims, incidents (read-only), claims supervisor dashboard
inventory:         inventory, reports

---

## 11. ENVIRONMENT VARIABLES (what you need in .env)

Required (will fail to start without these):
  SECRET_KEY=<openssl rand -hex 32>
  DATABASE_URL=postgresql+asyncpg://marsuser:PASSWORD@db:5432/mars_ems

Optional (graceful fallback if absent):
  B2FIELD_BASE_URL=https://gps.b2field.com (or Navixy URL)
  B2FIELD_SESSION_HASH=<from Navixy console>
  INFOBIP_API_KEY=<from Infobip dashboard>
  INFOBIP_BASE_URL=https://XXXXX.api.infobip.com
  REDIS_URL=redis://redis:6379/0
  ALLOWED_ORIGINS=https://your-frontend-domain.com

Never set (only in .env.example as placeholders):
  DATABASE_URL — contains password
  SECRET_KEY — cryptographic material
  B2FIELD_SESSION_HASH — live GPS token
  INFOBIP_API_KEY — billing credential

---

## 12. HOW TO RUN THE PROJECT

```bash
# Start all services
docker compose up -d

# Run migrations (in order)
docker compose exec backend python -c "
import asyncio
from app.database import engine
# Run each migration file
"
# Or run SQL files directly:
docker compose exec db psql -U marsuser -d mars_ems -f /migrations/001_initial_schema.sql

# Seed demo data (DEV ONLY — never production)
docker compose exec backend python scripts/seed_data.py

# Watch backend logs
docker compose logs -f backend

# Run frontend dev server
cd frontend && npm install && npm run dev
```

---

## 13. WORK ORDER — WHAT TO BUILD NEXT

Sprint 1 (security — do this before committing any new code):
  1. Add .gitignore for .env
  2. Add pydantic validator for SECRET_KEY  
  3. Fix tenant_id filters on all GET endpoints (3 files)
  4. Apply RBAC guards to all mutating endpoints
  5. Fix role name format mismatch (hyphen → underscore in frontend)
  6. Fix _find_supervisor_phones() pass statement + add phone_number to User

Sprint 2 (reliability):
  7. Fix escalation timezone bug (.replace → .astimezone)
  8. Replace SELECT MAX incident ID with PostgreSQL sequence
  9. Enable TLS in nginx  
  10. Remove --reload from Docker CMD
  11. Remove host port bindings for postgres and redis
  12. Connect Redis and implement JWT blocklist + logout endpoint

Sprint 3 (build Claims backend):
  13. Design claims DB schema (migration 007)
  14. Build /api/v1/claims router
  15. Wire PCR completion → auto-create draft claim
  16. Connect frontend claims.ts service to real API

Sprint 4 (build Inventory backend):
  17. Design inventory DB schema (migration 008)
  18. Build /api/v1/inventory router  
  19. Wire AppStateContext.logInventoryUsage() to backend
  20. Connect frontend inventory.ts service to real API

Sprint 5 (operational completeness):
  21. Build User Management API (/api/v1/users)
  22. Build Events module
  23. Build Audit Log table + middleware
  24. Expose GPS history endpoint
  25. Add ambulance CRUD endpoints

---

## 14. QUALITY GATES

Before merging any PR:
  □ Every new backend endpoint has tenant_id filter
  □ Every new mutating endpoint uses correct role guard (not RequireAny)
  □ Every new DB table has: tenant_id, created_at, updated_at, created_by, deleted_at
  □ Every new migration file wraps in BEGIN; ... COMMIT;
  □ No secrets in any committed file
  □ TypeScript strict mode — no `any` types on API response shapes
  □ New endpoints return the standard {success, data, message, timestamp} shape

---

## 15. FILE STRUCTURE QUICK REFERENCE

```
mars-ems/
├── backend/
│   ├── app/
│   │   ├── main.py              ← add new routers here
│   │   ├── config.py            ← all env config here
│   │   ├── database.py          ← SQLAlchemy session
│   │   ├── core/
│   │   │   ├── security.py      ← JWT helpers
│   │   │   └── dependencies.py  ← auth guards (use these!)
│   │   ├── models/              ← ORM models (one file per table)
│   │   ├── schemas/             ← Pydantic I/O schemas
│   │   ├── api/v1/              ← route handlers
│   │   ├── services/            ← business logic
│   │   └── integrations/        ← external API clients
│   ├── migrations/versions/     ← SQL migrations (run in order)
│   ├── scripts/seed_data.py     ← DEV ONLY seeder
│   ├── .env                     ← NEVER COMMIT (gitignore this)
│   └── .env.example             ← commit this (placeholders only)
├── frontend/src/app/
│   ├── App.tsx                  ← routes + guards
│   ├── contexts/
│   │   ├── RoleContext.tsx      ← auth + permissions
│   │   └── AppStateContext.tsx  ← global state + polling
│   ├── services/                ← API call layer
│   ├── types/                   ← TypeScript types
│   └── utils/mockData.ts        ← types + mock data
├── nginx/nginx.conf             ← reverse proxy
└── docker-compose.yml           ← service orchestration
```

---

Start by reading the files you need for whatever task you're about to do, then
proceed. The assessment report is in the repo root as MARS_EMS_Assessment_Report.docx
for detailed findings with exact line references.
```

