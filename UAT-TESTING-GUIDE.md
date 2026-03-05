![1772433050372](image/UAT-TESTING-GUIDE/1772433050372.png)![1772433052593](image/UAT-TESTING-GUIDE/1772433052593.png)![1772433055104](image/UAT-TESTING-GUIDE/1772433055104.png)![1772433065990](image/UAT-TESTING-GUIDE/1772433065990.png)# MARS EMS — User Acceptance Testing Guide
## MVP Dispatch Module · v0.1 · March 2026

---

> **Purpose:** This guide is for the UAT testing group evaluating the MARS EMS MVP before Phase 2 development begins. It covers what the system currently does, what to test, how to test it step by step, and what to report when you find issues.

---

## Table of Contents

1. [System Access](#1-system-access)
2. [Test Accounts](#2-test-accounts)
3. [MVP Scope — What Is and Isn't Live](#3-mvp-scope)
4. [Capability Checklist — MVP vs Full System](#4-capability-checklist)
5. [Test Scenarios by Role](#5-test-scenarios-by-role)
6. [API Testing (Technical Testers)](#6-api-testing)
7. [Known Limitations](#7-known-limitations)
8. [How to Report Issues](#8-how-to-report-issues)

---

## 1. System Access

| Interface | URL | Notes |
|-----------|-----|-------|
| Frontend App | http://localhost:5174 | React UI — primary testing surface |
| Backend API | http://localhost:8000 | Direct API access |
| API Docs (Swagger) | http://localhost:8000/docs | Interactive API explorer |
| API Docs (ReDoc) | http://localhost:8000/redoc | Readable API reference |

> **If the system is not running:** Contact the development team. Do not attempt to start it yourself.

---

## 2. Test Accounts

All accounts use the password: **`demo1234`**

| Role | Email | What They Can Do |
|------|-------|-----------------|
| Platform Admin | marcus.chen@emsplatform.io | Platform-level settings, all tenants |
| Admin | sarah.moyo@mars.co.zw | MARS org admin, crew management |
| Inventory | john.ncube@mars.co.zw | Inventory and equipment tracking |
| Claims | grace.mutasa@mars.co.zw | Process insurance claims |
| Claims Supervisor | alice.moyo@mars.co.zw | Approve/reject claims |
| **Dispatcher** | **michael.banda@mars.co.zw** | **Primary test role — full dispatch workflow** |
| Driver | david.mutasa@mars.co.zw | Receive assignments, update status, submit PCR |

> **Focus most testing on the Dispatcher and Driver roles** — these are the core of the MVP.

---

## 3. MVP Scope

### What is LIVE (backed by real PostgreSQL database)

| Area | Live |
|------|------|
| User authentication (login/logout) | YES — real JWT auth against DB |
| Incident list — view all incoming/active | YES — real DB |
| Incident detail — patient info, timeline, notes | YES — real DB |
| Create new incident | YES — real DB |
| Dispatch ambulance to incident | YES — real DB (atomic transaction) |
| Incident status updates | YES — real DB |
| Ambulance list + status | YES — real DB |
| Filter ambulances by status (available/dispatched) | YES — real DB |
| GPS locations (ambulance map positions) | YES — stub data (fixed coords), real B2Field wired in Phase 2 |
| Patient Care Report (PCR) — view completed example | YES — real DB (INC003 has a full PCR) |

### What is MOCK (in-memory only, resets on page refresh)

| Area | Status | Phase |
|------|--------|-------|
| Crew management UI (assign/unassign) | Mock — UI works, not saved to DB | Phase 2 |
| Inventory management | Mock | Phase 3 |
| Claims submission | Mock | Phase 3 |
| Claims approval workflow | Mock | Phase 3 |
| SMS notifications on dispatch | Stub — logged but not sent | Phase 2 |
| Real GPS tracking (live B2Field feed) | Stub — static positions | Phase 2 |
| Health 263 / Ecosure integrations | Stub | Phase 3 |

---

## 4. Capability Checklist

### MVP (Current) vs Full System

```
AUTHENTICATION
[x] Login with email + password
[x] Role-based access control (7 roles)
[x] Session persists on page refresh
[ ] Password reset via email            → Phase 3
[ ] Two-factor authentication           → Phase 3
[ ] SSO / Active Directory              → Future

INCIDENT MANAGEMENT
[x] View all incidents (list)
[x] Filter incidents by status
[x] View full incident detail
[x] View patient information
[x] View incident timeline
[x] Create new incident (dispatcher)
[x] Dispatch ambulance to incident
[x] Update incident status (en_route → on_scene → transporting → completed)
[x] Attach Patient Care Report (PCR)
[x] View completed PCR with vitals and treatment
[ ] Incident search / full-text search   → Phase 2
[ ] Incident export to PDF               → Phase 3
[ ] Caller callback integration          → Phase 3
[ ] Priority escalation rules            → Phase 3
[ ] Multi-ambulance dispatch (mass casualty) → Phase 3

AMBULANCE MANAGEMENT
[x] View all ambulances + status
[x] Filter by availability
[x] View ambulance location (static stub)
[x] Update ambulance status manually
[ ] Real-time GPS tracking (live)        → Phase 2
[ ] GPS breadcrumb history               → Phase 2
[ ] Ambulance maintenance scheduling     → Phase 3
[ ] Out-of-service reporting             → Phase 3
[ ] Fleet utilization reports            → Phase 3

CREW MANAGEMENT
[x] View crew members (mock — UI only)
[x] View crew assignments (mock)
[ ] Crew data saved to database          → Phase 2
[ ] Assign crew to ambulance (live)      → Phase 2
[ ] Crew availability tracking (live)    → Phase 2
[ ] Crew shift scheduling                → Phase 3
[ ] Driver mobile app                    → Phase 3

DISPATCH WORKFLOW
[x] Dispatcher creates incident
[x] Dispatcher selects ambulance + assigns crew
[x] Dispatch is recorded atomically (incident + ambulance status flip together)
[x] Incident timeline updated on dispatch
[ ] SMS alert to crew on dispatch        → Phase 2
[ ] Driver receives notification in-app  → Phase 2
[ ] Driver app (mobile)                  → Phase 3

PATIENT CARE REPORT (PCR)
[x] View completed PCR (example: INC003)
[x] PCR includes: vitals, history, allergies, treatment, medications
[x] PCR attached to incident permanently
[ ] Driver submits PCR via UI            → Phase 2 (UI exists, not wired to DB)
[ ] PCR sent to Health 263               → Phase 3
[ ] PCR sent to Ecosure                  → Phase 3
[ ] PCR PDF generation                   → Phase 3

CLAIMS
[x] Claims list UI (mock data)
[x] Claims supervisor approval UI (mock)
[ ] Claims backed by real DB             → Phase 3
[ ] Insurance portal integration         → Phase 3

INVENTORY
[x] Inventory tracking UI (mock data)
[x] Usage logging UI (mock)
[ ] Inventory backed by real DB          → Phase 3
[ ] Restock alerts                       → Phase 3

REPORTING & ANALYTICS
[ ] Response time reports                → Phase 3
[ ] Incident volume dashboard            → Phase 3
[ ] Crew utilization reports             → Phase 3
[ ] Financial/billing reports            → Phase 3

PLATFORM (Multi-Tenant)
[x] Tenant isolation (tenant_id on all records)
[x] Platform admin can see all tenants
[ ] Tenant onboarding workflow           → Phase 3
[ ] Per-tenant billing                   → Phase 3
```

---

## 5. Test Scenarios by Role

---

### SCENARIO A — Dispatcher: Full Incident Lifecycle
**Role:** Dispatcher (`michael.banda@mars.co.zw`)
**Goal:** Create and dispatch a new incident end-to-end

**Steps:**
1. Go to http://localhost:5174
2. Log in as `michael.banda@mars.co.zw` / `demo1234`
3. You should land on the **Dispatcher Dashboard**
4. Note the existing incidents — INC001, INC002 (incoming), INC003 (completed)

**Create a new incident:**

5. Click **New Incident** (or equivalent button)
6. Fill in:
   - Type: `Respiratory Distress`
   - Priority: `High`
   - Address: `12 Churchill Ave, Harare`
   - Patient Name: `Tendai Moyo`
   - Patient Age: `65`
   - Patient Gender: `Female`
   - Membership: `Health 263 - 555123456`
   - Description: `Elderly female, difficulty breathing, known asthmatic`
   - Caller: `Son, +263 77 999 8888`
7. Submit the form
8. **Expected:** New incident appears in the list with status `incoming`

**Dispatch the incident:**

9. Open the new incident
10. Click **Dispatch**
11. Select an available ambulance (MARS-03 or MARS-04 should be available)
12. Assign available crew members
13. Confirm dispatch
14. **Expected:**
    - Incident status changes to `dispatched`
    - Selected ambulance status changes to `dispatched`
    - Timeline entry added: `"Ambulance MARS-XX dispatched"`

**Pass to driver:**

15. Log out
16. Log in as `david.mutasa@mars.co.zw` (Driver)
17. **Expected:** Driver sees the dispatched incident in their assigned list
18. Update status to `en_route`
19. Update status to `on_scene`
20. Update status to `transporting`
21. Update status to `at_hospital`
22. Update status to `completed`
23. **Expected:** Each status change appears in the incident timeline

**Verify in API:**

24. Go to http://localhost:8000/docs
25. Authenticate (use the `/auth/login` endpoint to get a token, paste it in the Authorize button)
26. Call `GET /api/v1/incidents/{your-new-incident-id}`
27. **Expected:** Full incident record with all timeline entries visible

---

### SCENARIO B — Dispatcher: View Existing Data
**Role:** Dispatcher
**Goal:** Verify seeded data is correctly presented

**Steps:**
1. Log in as dispatcher
2. Open **INC001** (Cardiac Arrest — dispatched)
   - Verify: patient name John Moyo, age 58, Health 263 membership
   - Verify: priority is Critical
   - Verify: timeline shows "Call received"
3. Open **INC003** (Diabetic Emergency — completed)
   - Verify: full Patient Care Report is visible
   - Verify: vitals show Blood Pressure 100/70, Glucose 1.8
   - Verify: treatment includes `50% Dextrose 50ml IV`
   - Verify: full timeline from call received to completed
4. Open the **Ambulance list**
   - Verify: 4 ambulances shown (MARS-01 to MARS-04)
   - Verify: MARS-01 and MARS-02 show status `dispatched`
   - Verify: MARS-03 and MARS-04 show status `available`

---

### SCENARIO C — Driver: Status Updates
**Role:** Driver (`david.mutasa@mars.co.zw`)
**Goal:** Walk through the driver workflow for an active incident

**Steps:**
1. Log in as driver
2. Navigate to assigned incidents
3. Find a dispatched incident
4. Update status through the full chain:
   - `dispatched` → `en_route` → `on_scene` → `transporting` → `at_hospital` → `completed`
5. **Expected:** Each status change is saved (verify by refreshing the page — it should persist because the backend is real)

> **Note:** PCR submission UI exists but the submit action is not yet wired to the database in MVP. Submit will appear to succeed but data is not persisted. This is a known MVP limitation.

---

### SCENARIO D — Admin: Crew Management
**Role:** Admin (`sarah.moyo@mars.co.zw`)
**Goal:** View crew roster (note: mock data only in MVP)

**Steps:**
1. Log in as admin
2. Navigate to Crew Management
3. View the 5 crew members:
   - Dr. Tendai Chikowore (Emergency Physician) — assigned to MARS-01
   - EMT Sarah Khumalo (EMT-Advanced) — assigned to MARS-01
   - Paramedic John Ncube (Paramedic) — assigned to MARS-02
   - EMT Lisa Makoni (EMT-Basic) — assigned to MARS-02
   - Lead James Sibanda (Crew Lead) — assigned to MARS-03
4. **Expected:** Crew list renders correctly with roles and assignments
5. **Known limitation:** Changes made here (status, assignment) are not saved to the database in MVP — this is Phase 2 work

---

### SCENARIO E — Claims Workflow
**Role:** Claims (`grace.mutasa@mars.co.zw`) → Claims Supervisor (`alice.moyo@mars.co.zw`)
**Goal:** Walk through mock claims workflow

**Steps:**
1. Log in as Claims (`grace.mutasa@mars.co.zw`)
2. Navigate to Claims
3. Review the claims list
4. Open a claim and review details
5. Log out — log in as Claims Supervisor (`alice.moyo@mars.co.zw`)
6. Navigate to Claims Master List
7. Approve or reject a claim
8. **Expected:** UI responds correctly
9. **Known limitation:** All claims data is mock — nothing is saved. This is Phase 3.

---

### SCENARIO F — Multi-Role Session (Auth Boundary Test)
**Goal:** Verify users cannot access modules outside their role

**Steps:**
1. Log in as Driver (`david.mutasa@mars.co.zw`)
2. Try to manually navigate to `/dispatcher` or `/admin`
3. **Expected:** Redirected to driver dashboard or shown "Access Denied"
4. Log in as Claims (`grace.mutasa@mars.co.zw`)
5. Try to navigate to `/dispatcher`
6. **Expected:** Redirected or blocked
7. Log in as Platform Admin (`marcus.chen@emsplatform.io`)
8. **Expected:** Can access platform-level settings not visible to other roles

---

### SCENARIO G — Session Persistence
**Goal:** Verify login session survives page refresh

**Steps:**
1. Log in as any user
2. Refresh the browser (F5 or Cmd+R)
3. **Expected:** Still logged in, same dashboard shown — no redirect to login
4. Clear browser localStorage (DevTools → Application → Local Storage → Clear)
5. Refresh
6. **Expected:** Redirected to login page

---

## 6. API Testing

For technical testers who want to test the API directly.

### Authenticate

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"michael.banda@mars.co.zw","password":"demo1234"}'
```

Save the `token` from the response. Use it as `Bearer <token>` in all subsequent calls.

### Incident Endpoints

```bash
# List all incidents
curl -H "Authorization: Bearer <TOKEN>" http://localhost:8000/api/v1/incidents

# Filter by status
curl -H "Authorization: Bearer <TOKEN>" "http://localhost:8000/api/v1/incidents?status=incoming"

# Get single incident
curl -H "Authorization: Bearer <TOKEN>" http://localhost:8000/api/v1/incidents/INC001

# Create incident
curl -X POST http://localhost:8000/api/v1/incidents \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "Respiratory Distress",
    "priority": "high",
    "locationAddress": "12 Churchill Ave, Harare",
    "description": "Patient unable to breathe",
    "callerName": "Son",
    "callerPhone": "+263 77 999 8888"
  }'

# Dispatch ambulance (replace INC_ID with your new incident ID)
curl -X POST http://localhost:8000/api/v1/incidents/INC_ID/dispatch \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "ambulance_id": "AMB003",
    "crew_ids": ["U006"],
    "dispatcher_name": "Michael Banda"
  }'

# Update status
curl -X POST http://localhost:8000/api/v1/incidents/INC_ID/status \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"status": "en_route", "user": "David Mutasa"}'
```

### Ambulance Endpoints

```bash
# List all
curl -H "Authorization: Bearer <TOKEN>" http://localhost:8000/api/v1/ambulances

# Available only
curl -H "Authorization: Bearer <TOKEN>" "http://localhost:8000/api/v1/ambulances?status=available"

# GPS locations
curl -H "Authorization: Bearer <TOKEN>" http://localhost:8000/api/v1/ambulances/locations
```

### Swagger UI (Recommended for non-technical UAT)

1. Open http://localhost:8000/docs
2. Click **Authorize** (top right)
3. First call `POST /api/v1/auth/login` with your credentials
4. Copy the `token` from the response
5. Click **Authorize**, enter `Bearer <your-token>`
6. All endpoints are now accessible interactively

---

## 7. Known Limitations

These are **not bugs** — they are features scheduled for Phase 2 and Phase 3.

| Limitation | Impact | Scheduled |
|-----------|--------|-----------|
| Crew management changes not saved to DB | Assigning crew in UI resets on refresh | Phase 2 |
| GPS positions are static (not live) | Map shows fixed locations, not real vehicle positions | Phase 2 |
| PCR submission not saved to DB | Driver can fill PCR form but submit doesn't persist | Phase 2 |
| SMS not sent on dispatch | Dispatch works but crew are not texted | Phase 2 |
| Claims data is all mock | Claims workflow is UI-only demonstration | Phase 3 |
| Inventory data is all mock | Inventory module is UI-only demonstration | Phase 3 |
| No incident search | Cannot search by patient name, address, etc. | Phase 2 |
| No password reset | Contact admin to reset password | Phase 3 |

---

## 8. How to Report Issues

When you find a problem, report it with:

**Required:**
- **Role** you were logged in as
- **Scenario** you were running (A through G, or describe the action)
- **Expected** behaviour (what should have happened)
- **Actual** behaviour (what did happen)
- **Steps to reproduce** (numbered, exact)
- **Screenshot** if the issue is visual

**Optional but helpful:**
- Browser console errors (F12 → Console tab — copy any red errors)
- Network tab errors (F12 → Network tab — any red requests)
- The exact URL you were on

**Severity guide:**

| Severity | Meaning | Example |
|----------|---------|---------|
| **Critical** | System unusable | Cannot log in at all |
| **High** | Core workflow broken | Dispatch fails / incident not created |
| **Medium** | Feature not working | Status not updating correctly |
| **Low** | Visual/cosmetic | Typo, layout issue, wrong colour |
| **Feedback** | Suggestion | "Would be better if..." |

---

## Appendix A — Seeded Test Data

### Incidents

| ID | Type | Priority | Status | Patient |
|----|------|----------|--------|---------|
| INC001 | Cardiac Arrest | Critical | Dispatched | John Moyo, 58M |
| INC002 | Motor Vehicle Accident | High | Incoming | Unknown (mass casualty) |
| INC003 | Diabetic Emergency | Medium | Completed | Grace Chikwanda, 42F |

### Ambulances

| ID | Call Sign | Type | Status | Base | Crew |
|----|-----------|------|--------|------|------|
| AMB001 | MARS-01 | ALS | Dispatched | Harare Central | U002, U003 |
| AMB002 | MARS-02 | BLS | Dispatched | Harare Central | — |
| AMB003 | MARS-03 | Critical Care | Available | Avondale | U006 |
| AMB004 | MARS-04 | Rapid Response | Available | Eastlea | — |

### Crew Members (mock — Phase 2 will add to DB)

| ID | Name | Role | Assigned To |
|----|------|------|------------|
| U002 | Dr. Tendai Chikowore | Emergency Physician | AMB001 |
| U003 | EMT Sarah Khumalo | EMT-Advanced | AMB001 |
| U004 | Paramedic John Ncube | Paramedic | AMB002 |
| U005 | EMT Lisa Makoni | EMT-Basic | AMB002 |
| U006 | Lead James Sibanda | Crew Lead | AMB003 |

---

## Appendix B — Architecture Summary (for technical testers)

```
Browser → http://localhost:5174 (React + Vite)
              ↓  API calls to
Backend → http://localhost:8000 (FastAPI + Python)
              ↓  stores data in
Database → PostgreSQL (PostGIS) on port 5432
              ↓  sessions cached in
Cache    → Redis on port 6379
```

**What is real vs mock at the data layer:**

```
Login             → REAL  (PostgreSQL users table)
Incidents         → REAL  (PostgreSQL incidents table)
Ambulances        → REAL  (PostgreSQL ambulances table)
GPS Positions     → STUB  (hardcoded Harare coords — B2Field live feed in Phase 2)
Crew              → MOCK  (in-memory, UI only — PostgreSQL in Phase 2)
Claims            → MOCK  (in-memory, UI only — PostgreSQL in Phase 3)
Inventory         → MOCK  (in-memory, UI only — PostgreSQL in Phase 3)
```

---

*MARS EMS MVP · Internal UAT · Prepared by MARS Development Team · March 2026*
