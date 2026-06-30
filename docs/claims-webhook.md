# Claims lifecycle webhook

MARS creates local draft claims and publishes outbound `ticket.raised` and
`ticket.closed` events. Ticket writes and webhook outbox records commit in the same
database transaction; HTTP delivery is asynchronous and does not block dispatch.

## Receiver configuration

Set `CLAIMS_WEBHOOK_ENABLED=true`, `CLAIMS_WEBHOOK_URL`, and a long random
`CLAIMS_WEBHOOK_SECRET`. The receiver must return any HTTP 2xx after durably accepting
an event and must deduplicate using `eventId`.

MARS sends these headers:

- `X-MARS-Event-ID`: stable event UUID, reused for every retry.
- `X-MARS-Timestamp`: Unix timestamp in seconds.
- `X-MARS-Signature`: `v1=` plus the hex HMAC-SHA256 of
  `<timestamp>.<exact raw request body>`.

The receiver should reject timestamps more than five minutes old. This replay window
applies when receiving a request, not when comparing the event's `occurredAt` value.

## Contract version 1.0

```json
{
  "eventId": "4e6029ab-fdf7-446f-a17a-34ec266f3845",
  "eventType": "ticket.closed",
  "schemaVersion": "1.0",
  "occurredAt": "2026-06-30T10:15:00+00:00",
  "tenantId": "mars",
  "ticketId": "INC123",
  "outcome": "completed",
  "data": {
    "ticket": {},
    "patients": [],
    "closure": {},
    "service": {},
    "billables": {},
    "documents": []
  }
}
```

`ticket.raised` contains the ticket, location, transfer details, patients, payer and
pre-authorisation snapshot. `ticket.closed` additionally contains the outcome,
ambulance, service timestamps, Vaya distance quality, interventions, medications,
incident consumables, handover and supporting document IDs.

Vaya distance is `null` with `manualReviewRequired: true` when tracker mapping,
credentials, sufficient points, or complete history are unavailable. MARS never uses
development stub coordinates for claims.

Admins can inspect deliveries through `GET /api/v1/webhooks/deliveries` and replay an
event through `POST /api/v1/webhooks/deliveries/{eventId}/replay`.
