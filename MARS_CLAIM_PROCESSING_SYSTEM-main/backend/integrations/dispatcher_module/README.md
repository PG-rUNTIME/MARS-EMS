# MARS EMS dispatcher integration

Inbound integration with **mars-ems** dispatch module. MARS pushes
`ticket.raised` and `ticket.closed` lifecycle events; this module verifies
signatures, deduplicates by `eventId`, and upserts rows in `mars_claims`.

## Configuration

In `backend/.env` (must match `mars-ems` `backend/.env`):

```env
MARS_WEBHOOK_SECRET=mars-integration-shared-secret-dev
MARS_EMS_BASE_URL=http://localhost:8000
MARS_EMS_TIMEOUT_SECONDS=15
```

In **mars-ems** `backend/.env` only:

```env
CLAIMS_WEBHOOK_ENABLED=true
CLAIMS_WEBHOOK_URL=http://localhost:8001/api/webhooks/mars
CLAIMS_WEBHOOK_SECRET=mars-integration-shared-secret-dev
```

> Webhooks hit Django on **port 8001**. The React UI at http://localhost:5180
> proxies `/api` to Django.

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/api/webhooks/mars` | HMAC signature | Receive `ticket.raised` / `ticket.closed` |
| GET | `/api/integrations/dispatcher/health` | None | MARS EMS connectivity check |
| GET | `/api/integrations/dispatcher/claims/{id}` | JWT | Claim + dispatcher webhook context |
| GET | `/api/integrations/dispatcher/tickets/{ticketId}` | JWT | All claims for an incident |
| GET | `/api/integrations/dispatcher/events` | JWT | Webhook processing audit log |

## Data mapping

Reuses existing `mars_claims` columns:

| MARS webhook field | `mars_claims` column |
|--------------------|----------------------|
| `ticketId` | `incident_id`, `call_sheet_number` |
| `data.patients[n].patientNumber` | `patient_number` |
| `data.patients[n].name` | `patient_name` |
| `data.patients[n].payer.membershipNumber` | `medical_aid_number` |
| `data.patients[n].payer.medicalAidProviderName` | `caller_info` |
| `data.ticket.pickup.address` | `location` |
| `data.ticket.callTime` | `treatment_date` |
| `data.billables.interventions` | `procedures` |
| `data.billables.medications` | `medications` |
| `data.billables.consumables` | `equipment_used` |
| `data.service.distance.distanceKm` | `distance_km` |
| `outcome` | `status` (`Cancelled` / `Pending`) |

Full raw payloads are stored in `mars_webhook_events.payload` for detail APIs.

## Local test

```bash
# 1. Start claim-processing stack (port 8001 / 5180)
cd mars-claim-processing-system && npm run dev

# 2. Enable webhook in mars-ems .env and restart mars_backend

# 3. Create/close an incident in MARS EMS — webhook delivers automatically

# 4. Fetch enriched claim detail (JWT from POST /api/auth/login)
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:8001/api/integrations/dispatcher/tickets/INC001
```

## Postman

Import `postman/mars-dispatcher.postman_collection.json` and
`postman/mars-dispatcher.postman_environment.json`. See `postman/README.md` for
run order (signed webhooks, duplicate delivery, negative tests, dispatcher read APIs).
