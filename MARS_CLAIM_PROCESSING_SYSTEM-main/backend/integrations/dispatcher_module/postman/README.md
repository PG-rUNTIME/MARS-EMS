# MARS Dispatcher — Postman collection

Postman v2.1.0 collection + environment for the MARS EMS dispatcher integration on the claims platform.

## Files

- `mars-dispatcher.postman_collection.json` — Setup, inbound webhooks, dispatcher read APIs, negative tests
- `mars-dispatcher.postman_environment.json` — `base_url`, login, `webhook_secret`, `ticket_id`, `claim_id`

## Import

1. **File → Import** and add both JSON files.
2. Select environment **MARS Dispatcher - Local** in the top-right switcher.

## Prerequisites

In `backend/.env`:

```env
MARS_WEBHOOK_SECRET=mars-integration-shared-secret-dev
MARS_EMS_BASE_URL=http://localhost:8000
```

Must match `CLAIMS_WEBHOOK_SECRET` in **mars-ems** `backend/.env`. Start the claims stack (`npm run dev` → Django on **8001**).

## Recommended run order

| Step | Folder | Request | Sets |
|------|--------|---------|------|
| 1 | Setup | Auth: Login | `{{token}}` |
| 2 | Setup | Dispatcher: Health | — |
| 3 | Webhooks | ticket.raised (signed) | `{{event_id}}`, `{{claim_id}}` |
| 4 | Webhooks | ticket.raised (duplicate) | — |
| 5 | Webhooks | ticket.closed (signed) | — |
| 6 | Dispatcher | Ticket claims + events | — |
| 7 | Dispatcher | Claim detail | — |
| 8 | Dispatcher | Webhook audit log | — |

**Negative tests** folder: bad signature, stale timestamp — run anytime.

## Environment variables

| Variable | Default | Notes |
|----------|---------|-------|
| `base_url` | `http://localhost:8001` | Claims Django backend |
| `email` | `admin@mars.co.zw` | Seeded admin (`seed_mars`) |
| `password` | `admin123` | Seeded password |
| `token` | (empty) | Set by **Auth: Login** |
| `webhook_secret` | `mars-integration-shared-secret-dev` | Must match `MARS_WEBHOOK_SECRET` **and** mars-ems `CLAIMS_WEBHOOK_SECRET` |
| `ticket_id` | `INC-POSTMAN-001` | Used in webhook bodies |
| `claim_id` | (empty) | Set by **ticket.raised** response |
| `event_id` | (empty) | Set by webhook pre-request script |

## Webhook signing

Inbound webhook requests use a collection **pre-request script** that computes:

```
v1=<hex HMAC-SHA256 of "<X-MARS-Timestamp>.<raw body>">
```

Do not pretty-print the JSON body after signing — whitespace changes invalidate the signature.

**Invalid signature?** Ensure the same secret on both sides:

| Project | Variable | Example |
|---------|----------|---------|
| mars-claim-processing-system | `MARS_WEBHOOK_SECRET` | `mars-integration-shared-secret-dev` |
| mars-ems | `CLAIMS_WEBHOOK_SECRET` | same value |

mars-ems also needs `CLAIMS_WEBHOOK_URL=http://localhost:8001/api/webhooks/mars` (not `claims.example.com`).

## API routes covered

| Method | Path | Auth |
|--------|------|------|
| POST | `/api/webhooks/mars` | HMAC (`X-MARS-Signature`) |
| GET | `/api/integrations/dispatcher/health` | None |
| GET | `/api/integrations/dispatcher/tickets/{ticketId}` | JWT |
| GET | `/api/integrations/dispatcher/claims/{id}` | JWT |
| GET | `/api/integrations/dispatcher/events` | JWT |
| GET | `/api/claims?incidentId={ticketId}` | JWT |
