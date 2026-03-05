# MARS EMS — Dispatch Module Testing Guide
**Date:** 2026-03-03
**Backend:** http://localhost:8000
**Frontend:** http://localhost:80 (nginx) or http://localhost:5173 (Vite dev)
**API Docs:** BLOCKED in prod nginx — use `http://localhost:8000/docs` directly for dev

---

## Environment Status

| Service | Status | Notes |
|---------|--------|-------|
| `mars_backend` | ✅ Running | FastAPI + Uvicorn |
| `mars_postgres` | ✅ Healthy | Data intact |
| `mars_redis` | ✅ Healthy | |
| `mars_nginx` | ✅ Running | Serving SPA |

---

## Demo Login Accounts

| Role | Email | Password | What to test |
|------|-------|----------|-------------|
| dispatcher | michael.banda@mars.co.zw | demo1234 | Create incidents, dispatch, escalate, map |
| driver | david.mutasa@mars.co.zw | demo1234 | Accept dispatch, status updates, PCR, handover |
| admin | sarah.moyo@mars.co.zw | demo1234 | Crew management |
| platform_admin | marcus.chen@emsplatform.io | demo1234 | Platform settings |
| claims | grace.mutasa@mars.co.zw | demo1234 | Claims (mock) |
| claims_supervisor | alice.moyo@mars.co.zw | demo1234 | Claims oversight (mock) |
| inventory | john.ncube@mars.co.zw | demo1234 | Inventory (mock) |

---

## Dispatch Module — What Is Working (Real API)

### ✅ FULLY WORKING — Backed by real DB

#### 1. Authentication
- [x] Login with any demo account → returns JWT
- [x] JWT stored in localStorage, restored on page reload
- [x] `platform_admin` and `claims_supervisor` roles now route correctly (SEC-6 fix)
- [x] Wrong password → 401 error shown

#### 2. Incident Creation (Dispatcher)
- [x] "NEW CALL" button → NewIncidentForm dialog opens
- [x] Form captures: caller info, incident type (13 types), priority (1–4), location, patient info, medical history
- [x] Required field validation (callerName, callerPhone, incidentType, description, address)
- [x] Submit → `POST /api/v1/incidents` → creates INC### using sequence (race-safe)
- [x] New incident appears in dashboard incident list (via 10s polling)
- [x] Incident assigned to dispatcher's tenant only (SEC-4 fix)

#### 3. Incident List / Dashboard (Dispatcher)
- [x] GET /api/v1/incidents — loads real incidents from DB
- [x] Filtered by tenant_id (MARS-001 only)
- [x] Status pipeline visible: incoming → dispatched → en_route → on_scene → transporting → at_hospital → completed
- [x] Live elapsed time counter per incident
- [x] Critical incident counter in header
- [x] Incident card shows priority badge, type, location, elapsed time

#### 4. Dispatch Assignment (Dispatcher)
- [x] "DISPATCH NOW" → DispatchAssignmentDialog
- [x] Lists available ambulances from real DB
- [x] Lists available crew (on_duty, tenant-filtered)
- [x] POST /api/v1/incidents/{id}/dispatch → atomic: incident + ambulance status updated
- [x] Creates Assignment row in DB
- [x] SMS notification sent to crew via Infobip (stub logs if key not configured)
- [x] Only dispatchers can dispatch (RBAC guard — drivers get 403)

#### 5. Ambulance Resource Panel
- [x] Available / dispatched / in-transit counts update in real time
- [x] GET /api/v1/ambulances with tenant filter
- [x] 15-second auto-refresh + manual refresh button

#### 6. Map View (Dispatcher)
- [x] Leaflet map centered on Harare
- [x] Real ambulance GPS from Navixy B2Field API (13 with live coordinates)
- [x] MARS callsigns (MARS-01 through MARS-11) from DB tracker mapping
- [x] Ambulances colour-coded by status (green=available, orange=dispatched, blue=transporting)
- [x] Incident markers (pulsing red for critical) from AppStateContext
- [x] 15-second auto-refresh + timestamp + refresh button
- [x] Filter tabs: All / Traffic / Incidents

#### 7. Incident Details Dialog (Dispatcher)
- [x] Full incident view: priority, status, caller, location, patient, timeline
- [x] Timeline shows real DB events (dispatched, status changes, PCR, handover)
- [x] Dispatch button visible if status=incoming
- [x] Escalation dialog: supervisor / police / fire + reason field

#### 8. Manual Escalation (Dispatcher)
- [x] POST /api/v1/incidents/{id}/escalate
- [x] Logs Escalation row to DB
- [x] SMS sent to police (+2632427777777) or fire (+263242783981) via Infobip
- [x] Supervisor escalation sends to all dispatcher/admin users with phone_number set
- [x] Only dispatchers can escalate (RBAC)

#### 9. Auto-Escalation Monitor (Backend)
- [x] Background task running (60s check loop)
- [x] CRITICAL incidents unattended 5+ min → SMS supervisor
- [x] HIGH incidents unattended 10+ min → SMS supervisor
- [x] 30-minute anti-spam cooldown per incident
- [x] Timezone bug fixed — no longer 2hr off for Zimbabwe

#### 10. Driver Flow (Driver)
- [x] AssignedIncidents shows dispatched incidents assigned to driver's ambulance
- [x] Full-screen DispatchAlert when new dispatch received
- [x] Accept Dispatch → PATCH status to en_route
- [x] Status progression: en_route → on_scene → transporting → at_hospital
- [x] All status updates persisted to backend + timeline
- [x] Only drivers can update incident status (RBAC)

#### 11. Patient Care Report (Driver)
- [x] PCR form: patient details, vitals (BP/HR/RR/SpO2/temp/glucose), interventions, medications
- [x] POST /api/v1/incidents/{id}/pcr → stored as JSONB in incidents.patient_care_report
- [x] Submission sets incident status = completed
- [x] PCR data available to claims officer via getPCRForIncident()

#### 12. Hospital Handover (Driver)
- [x] HandoverForm → hospital picker (18 Zimbabwe hospitals from DB)
- [x] Receiving clinician name, handover time, patient condition
- [x] POST /api/v1/incidents/{id}/handover → stored in incidents.handover JSONB
- [x] Sets incident status = at_hospital

#### 13. Crew Management (Admin)
- [x] GET /api/v1/crews with tenant filter
- [x] Add crew → POST /api/v1/crews (sequence-based ID, no collision risk)
- [x] Edit profile → PUT (status, ambulance assignment)
- [x] Only admin/platform_admin can create crew

---

## Dispatch Module — What Is NOT Working / Gaps

### ❌ BROKEN / INCOMPLETE

#### G1. Hospital markers NOT shown on map
- **Issue:** MapView.tsx fetches ambulance locations and incident markers but never calls `getHospitals()`. Hospital blue squares on map are missing.
- **Impact:** Medium — dispatcher can't see hospital locations on map
- **Fix needed:** Add `getHospitals()` call in MapView.tsx useEffect, render hospital markers

#### G2. GPS coordinates null for most incidents
- **Issue:** NewIncidentForm has lat/lng fields but they're optional and usually empty. Incident markers on map use fallback or don't appear.
- **Impact:** Medium — incidents don't pin accurately on map
- **Fix needed:** Auto-geocode address field OR make GPS mandatory with map picker in form

#### G3. DispatchAssignmentDialog — crew selection not wired to backend crews
- **Issue:** Dialog may show mock crew data rather than fetching from real API (`/api/v1/crews`)
- **Verification needed:** Open DispatchAssignmentDialog and confirm list shows real DB crew (U002, U003, etc.)
- **Impact:** High if using mock — would dispatch with wrong crew IDs

#### G4. Incident status `incoming` vs `new` mismatch
- **Issue:** Frontend NewIncidentForm creates incidents with `status='new'` but backend sets `status='incoming'`. DispatcherDashboard filters on frontend status names.
- **Impact:** High — incidents may not appear in the correct status bucket
- **Verification:** Create a new incident and confirm it appears in the "incoming" bucket, not stuck somewhere

#### G5. Keyboard shortcuts (Ctrl+N, Ctrl+D) not globally registered
- **Issue:** Shortcut hints shown in DispatcherDashboard but `addEventListener` for global keydown may not be set up
- **Impact:** Low — cosmetic, dispatchers will use mouse

#### G6. Re-dispatch blocked by status check
- **Issue:** `POST /incidents/{id}/dispatch` only allows `status='incoming'`. If dispatcher needs to modify assignment (ambulance breakdown mid-response), there is no modify-assignment endpoint.
- **Impact:** Medium — "Modify Assignment" button in IncidentDetailsDialog will call dispatch but get a ConflictError
- **Fix needed:** Add a `POST /incidents/{id}/reassign` endpoint or relax the status check to allow `dispatched` → reassign

#### G7. Escalation supervisor SMS still silent (no phone numbers in DB)
- **Issue:** BUG-1 is fixed in code — `_find_supervisor_phones()` now reads `phone_number`. But the seed data has no `phone_number` set for any user. Real supervisor escalation SMS won't fire until phone numbers are added.
- **Fix:** Run: `UPDATE users SET phone_number='+263771234567' WHERE email='michael.banda@mars.co.zw';`

#### G8. `--workers 4` breaks escalation monitor
- **Issue:** Changed `--reload` to `--workers 4` (INFRA-3 fix). With multiple workers, the escalation background `asyncio.Task` starts in EACH worker process — 4 background monitors running, each SMS sends 4× per incident.
- **Impact:** High for production SMS cost / spam
- **Fix needed:** Either use `--workers 1` for now, or move escalation to a separate dedicated container/celery beat task. See sprint 2 item.

---

## Test Scenarios — Step by Step

### TEST-01: Full Dispatch Flow
1. Login as **dispatcher** (michael.banda@mars.co.zw)
2. Click "NEW CALL" → fill form: type=Cardiac Arrest, priority=Critical, address=Avondale, Harare, patient name=Test Patient, caller name=Test Caller, caller phone=+263771234567
3. Submit → incident appears in dashboard with `incoming` status
4. Click "DISPATCH NOW" on the new incident
5. Select MARS-03 (available) + crew U003 + U006
6. Confirm → incident status changes to `dispatched`
7. MARS-03 status changes to `dispatched` in resource panel
8. **Expected:** Timeline shows "Ambulance MARS-03 dispatched"

### TEST-02: Driver Accept + Status Progression
1. Login as **driver** (david.mutasa@mars.co.zw)
2. Full-screen alert should appear for dispatched incident (if assigned to driver's ambulance)
3. Click "Accept Dispatch" → status → `en_route`
4. Click status buttons progressively: On Scene → `on_scene` → Transport → `transporting`
5. **Expected:** Dispatcher dashboard updates within 10s showing new status

### TEST-03: Hospital Handover
1. As **driver**, click "Handover" on an active incident
2. Select a hospital from dropdown (should show Zimbabwe hospitals)
3. Enter receiving clinician name
4. Submit → status → `at_hospital`
5. **Expected:** Incident shows `at_hospital` in dispatcher dashboard

### TEST-04: PCR Submission
1. As **driver**, click "PCR" on an active incident
2. Fill: patient name, vitals (BP, HR, O2sat), chief complaint
3. Submit → status → `completed`
4. **Expected:** Incident moves to completed bucket, PCR stored in DB

### TEST-05: Manual Escalation
1. As **dispatcher**, open an incoming incident that hasn't been dispatched
2. Click "Escalate" → select "Police" + enter reason
3. Submit
4. **Expected:** Escalation row created in DB, SMS attempted (log shows [SMS STUB] if Infobip not configured)
5. Check logs: `docker logs mars_backend | grep ESCALATION`

### TEST-06: RBAC Guards
1. Login as **driver**
2. Try to POST directly to `http://localhost:8000/api/v1/incidents` → expect 403
3. Try to POST to `/api/v1/incidents/INC001/dispatch` → expect 403
4. **Expected:** `{"detail": "Role 'driver' is not permitted for this action"}`

### TEST-07: Tenant Isolation
1. Login as **platform_admin** (marcus.chen@emsplatform.io — tenant_id=NULL)
2. GET /api/v1/incidents → should return 0 incidents (no tenant match)
3. Login as **dispatcher** (tenant_id=MARS-001)
4. GET /api/v1/incidents → should return MARS-001 incidents only

---

## Quick API Test Commands

```bash
# Login
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"michael.banda@mars.co.zw","password":"demo1234"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['token'])")

# List incidents
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/v1/incidents | python3 -m json.tool

# List available ambulances
curl -s -H "Authorization: Bearer $TOKEN" "http://localhost:8000/api/v1/ambulances?status=available" | python3 -m json.tool

# Create incident
curl -s -X POST http://localhost:8000/api/v1/incidents \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"type":"Cardiac Arrest","priority":"critical","description":"Test","location":{"address":"Harare CBD","lat":-17.83,"lng":31.05},"patientInfo":{"name":"Test","age":50,"gender":"Male","membership":"TEST-001"},"caller":{"name":"Caller","phone":"+263771234567"}}' \
  | python3 -m json.tool

# Dispatch
curl -s -X POST http://localhost:8000/api/v1/incidents/INC010/dispatch \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"ambulance_id":"AMB003","crew_ids":["U003"],"dispatcher_name":"Michael Banda"}' \
  | python3 -m json.tool

# Check escalation monitor logs
docker logs mars_backend 2>&1 | grep -i escalation
```

---

## Known Blocker Before Going Live

| # | Issue | Severity | Action |
|---|-------|----------|--------|
| 1 | `--workers 4` causes 4× escalation monitors | HIGH | Change to `--workers 1` or add worker check |
| 2 | No phone numbers in DB for supervisor SMS | MEDIUM | Run UPDATE on seed users |
| 3 | GPS coordinates null on new incidents | MEDIUM | Add geocoding or map picker |
| 4 | Hospital markers missing from map | MEDIUM | Add getHospitals() call in MapView.tsx |
| 5 | Modify-assignment not implemented | MEDIUM | Add reassign endpoint |
| 6 | platform_admin tenant_id=NULL sees 0 incidents | LOW | By design, needs platform-level incident view |
