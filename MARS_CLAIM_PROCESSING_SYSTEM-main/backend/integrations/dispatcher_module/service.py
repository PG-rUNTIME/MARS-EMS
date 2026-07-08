"""Process MARS EMS ticket.raised / ticket.closed webhook events."""

from __future__ import annotations

import json
import logging
from typing import Any

from django.db import transaction
from django.utils import timezone

from api.json_util import short_id
from api.models import Claim, Notification, WebhookEvent

from .mapper import closed_claim_fields, notification_fields, raised_claim_fields

logger = logging.getLogger(__name__)


class DispatcherWebhookService:
    def process(self, payload: dict[str, Any]) -> dict[str, Any]:
        event_id = payload.get("eventId")
        event_type = payload.get("eventType")
        if not event_id or not event_type:
            raise ValueError("eventId and eventType are required")

        if WebhookEvent.objects.filter(event_id=event_id).exists():
            existing = WebhookEvent.objects.get(event_id=event_id)
            return {
                "duplicate": True,
                "eventId": str(existing.event_id),
                "claims": list(
                    Claim.objects.filter(incident_id=payload.get("ticketId")).values_list("id", flat=True)
                ),
            }

        with transaction.atomic():
            WebhookEvent.objects.create(
                event_id=event_id,
                event_type=event_type,
                ticket_id=payload.get("ticketId") or "",
                tenant_id=payload.get("tenantId"),
                payload=payload,
                processed_at=timezone.now(),
            )

            if event_type == "ticket.raised":
                claims = self._handle_raised(payload)
            elif event_type == "ticket.closed":
                claims = self._handle_closed(payload)
            else:
                raise ValueError(f"Unsupported eventType: {event_type}")

            self._upsert_notification(payload)
            return {"duplicate": False, "eventId": event_id, "claims": [c.id for c in claims]}

    def _patients(self, payload: dict[str, Any]) -> list[dict[str, Any]]:
        patients = payload.get("data", {}).get("patients") or []
        if not patients:
            return [{"patientNumber": 1}]
        return patients

    def _handle_raised(self, payload: dict[str, Any]) -> list[Claim]:
        claims: list[Claim] = []
        now = timezone.now()
        for patient in self._patients(payload):
            number = int(patient.get("patientNumber") or 1)
            fields = raised_claim_fields(payload, number)
            claim = Claim.objects.filter(
                incident_id=fields["incident_id"],
                patient_number=number,
            ).first()
            if claim is None:
                claim = Claim(
                    id=short_id(),
                    created_at=now,
                    history=[{
                        "time": now.isoformat(),
                        "action": "Created from ticket.raised webhook",
                        "user": "dispatcher",
                    }],
                    **fields,
                )
            else:
                for key, value in fields.items():
                    if value is not None:
                        setattr(claim, key, value)
                claim.history = (claim.history or []) + [{
                    "time": now.isoformat(),
                    "action": "Updated from ticket.raised webhook",
                    "user": "dispatcher",
                }]
            claim.updated_at = now
            claim.save()
            claims.append(claim)
        return claims

    def _handle_closed(self, payload: dict[str, Any]) -> list[Claim]:
        claims: list[Claim] = []
        now = timezone.now()
        for patient in self._patients(payload):
            number = int(patient.get("patientNumber") or 1)
            ticket_id = payload.get("ticketId")
            closed_fields = closed_claim_fields(payload, number)
            claim = Claim.objects.filter(incident_id=ticket_id, patient_number=number).first()
            if claim is None:
                raised_fields = raised_claim_fields(payload, number)
                claim = Claim(
                    id=short_id(),
                    created_at=now,
                    history=[],
                    **raised_fields,
                )
            for key, value in closed_fields.items():
                setattr(claim, key, value)
            claim.history = (claim.history or []) + [{
                "time": now.isoformat(),
                "action": f"Enriched from ticket.closed ({payload.get('outcome')})",
                "user": "dispatcher",
                "notes": json.dumps(payload.get("data", {}).get("closure") or {}),
            }]
            claim.updated_at = now
            claim.save()
            claims.append(claim)
        return claims

    def _upsert_notification(self, payload: dict[str, Any]) -> Notification:
        fields = notification_fields(payload)
        ticket_id = fields.get("incident_id")
        existing = Notification.objects.filter(
            incident_id=ticket_id,
            source_module="Dispatch",
        ).order_by("-timestamp").first()
        now = timezone.now()
        if existing and payload.get("eventType") == "ticket.raised":
            for key, value in fields.items():
                if value is not None:
                    setattr(existing, key, value)
            existing.timestamp = now
            existing.save()
            return existing
        return Notification.objects.create(
            id=short_id(),
            timestamp=now,
            **fields,
        )
