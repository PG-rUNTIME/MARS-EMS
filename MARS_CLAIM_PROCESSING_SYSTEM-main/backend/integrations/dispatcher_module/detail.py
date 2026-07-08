"""Build enriched claim detail responses using stored webhook payloads."""

from __future__ import annotations

from typing import Any

from api.json_util import claim_to_json
from api.models import Claim, WebhookEvent


def _event_summary(event: WebhookEvent) -> dict[str, Any]:
    return {
        "eventId": str(event.event_id),
        "eventType": event.event_type,
        "ticketId": event.ticket_id,
        "tenantId": event.tenant_id,
        "processedAt": event.processed_at.isoformat(),
    }


def _latest_payload(events: list[WebhookEvent]) -> dict[str, Any] | None:
    if not events:
        return None
    closed = [e for e in events if e.event_type == "ticket.closed"]
    if closed:
        return closed[-1].payload
    return events[-1].payload


def build_claim_detail(claim: Claim) -> dict[str, Any]:
    """Merge mars_claims row with dispatcher webhook context for a single claim."""
    events = list(
        WebhookEvent.objects.filter(ticket_id=claim.incident_id).order_by("processed_at")
    ) if claim.incident_id else []

    payload = _latest_payload(events)
    data = (payload or {}).get("data") or {}

    return {
        **claim_to_json(claim),
        "dispatcher": {
            "ticketId": claim.incident_id,
            "tenantId": (payload or {}).get("tenantId"),
            "latestEventType": (payload or {}).get("eventType"),
            "outcome": (payload or {}).get("outcome"),
            "events": [_event_summary(e) for e in events],
            "ticket": data.get("ticket"),
            "patients": data.get("patients") or [],
            "closure": data.get("closure"),
            "service": data.get("service"),
            "billables": data.get("billables"),
            "documents": data.get("documents") or [],
            "rawPayload": payload,
        },
    }


def build_ticket_claims(ticket_id: str) -> dict[str, Any]:
    """All processing claims for a dispatcher ticket plus webhook history."""
    claims = list(Claim.objects.filter(incident_id=ticket_id).order_by("patient_number"))
    events = list(WebhookEvent.objects.filter(ticket_id=ticket_id).order_by("processed_at"))
    payload = _latest_payload(events)
    return {
        "ticketId": ticket_id,
        "claimCount": len(claims),
        "claims": [build_claim_detail(c) for c in claims],
        "events": [_event_summary(e) for e in events],
        "latestPayload": payload,
    }
