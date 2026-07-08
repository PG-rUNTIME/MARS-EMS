"""Shared helpers for dispatcher integration tests."""

from __future__ import annotations

import hashlib
import hmac
import json
import time
import uuid

from django.utils import timezone


def sign_webhook_body(body: bytes, secret: str) -> tuple[str, str]:
    ts = str(int(time.time()))
    sig = hmac.new(secret.encode(), ts.encode() + b"." + body, hashlib.sha256).hexdigest()
    return ts, f"v1={sig}"


def build_ticket_raised_payload(
    *,
    ticket_id: str | None = None,
    patient_name: str = "Jane Moyo",
    membership_number: str = "CIM-556677",
    provider_name: str = "CIMAS",
    address: str = "45 Samora Machel Ave, Harare",
    event_id: str | None = None,
) -> dict:
    """Build a MARS EMS ticket.raised payload for a new dispatch callsheet."""
    ticket_id = ticket_id or f"INC{uuid.uuid4().hex[:6].upper()}"
    return {
        "eventId": event_id or str(uuid.uuid4()),
        "eventType": "ticket.raised",
        "schemaVersion": "1.0",
        "occurredAt": timezone.now().isoformat(),
        "tenantId": "MARS-001",
        "ticketId": ticket_id,
        "outcome": None,
        "data": {
            "ticket": {
                "category": "emergency",
                "type": "Medical Emergency",
                "priority": "high",
                "status": "incoming",
                "callTime": timezone.now().isoformat(),
                "pickup": {"lat": -17.8252, "lng": 31.0335, "address": address},
            },
            "patients": [{
                "patientNumber": 1,
                "name": patient_name,
                "age": 42,
                "gender": "female",
                "payer": {
                    "paymentMethod": "medical_aid",
                    "medicalAidProviderName": provider_name,
                    "membershipNumber": membership_number,
                    "preauthRequired": True,
                    "preauthCode": "PA-7788",
                },
            }],
        },
    }


def post_signed_webhook(client, payload: dict, secret: str = "test-secret"):
    body = json.dumps(payload, separators=(",", ":")).encode()
    ts, sig = sign_webhook_body(body, secret)
    return client.post(
        "/api/webhooks/mars",
        data=body,
        content_type="application/json",
        HTTP_X_MARS_TIMESTAMP=ts,
        HTTP_X_MARS_SIGNATURE=sig,
    )
