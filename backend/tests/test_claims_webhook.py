import hashlib
import hmac
import json
import uuid

import pytest

from app.integrations.b2field import B2FieldClient
from app.models.webhook_outbox import WebhookOutbox
from app.schemas.incident import CreateIncidentRequest
from app.services import claims_webhook_service
from app.services.claims_webhook_service import _haversine_km, deliver_one, retry_delay_seconds, serialize_and_sign


def test_hmac_signs_exact_json_body():
    payload = {"eventId": "event-1", "eventType": "ticket.raised", "data": {"name": "Patient"}}
    raw, headers = serialize_and_sign(payload, "shared-secret", "1700000000")

    expected = hmac.new(
        b"shared-secret",
        b"1700000000." + raw,
        hashlib.sha256,
    ).hexdigest()
    assert json.loads(raw) == payload
    assert headers["X-MARS-Event-ID"] == "event-1"
    assert headers["X-MARS-Signature"] == f"v1={expected}"


def test_retry_schedule_caps_at_24_hours():
    assert retry_delay_seconds(1) == 60
    assert retry_delay_seconds(2) == 300
    assert retry_delay_seconds(10) == 86400


def test_haversine_returns_driven_segment_length():
    distance = _haversine_km(
        {"lat": -17.8252, "lng": 31.0335},
        {"lat": -17.8300, "lng": 31.0500},
    )
    assert 1.0 < distance < 3.0


@pytest.mark.asyncio
async def test_vaya_history_never_returns_stub_points_without_credentials(monkeypatch):
    client = B2FieldClient()
    monkeypatch.setattr(client, "_hash", lambda: "")
    assert await client.get_tracker_history("tracker-1", "2026-01-01 00:00:00", "2026-01-01 01:00:00") == []


def test_subscription_billing_is_rejected():
    with pytest.raises(ValueError):
        CreateIncidentRequest(
            type="Transfer",
            location={"address": "Harare"},
            description="Patient transfer",
            paymentMethod="subscription",
        )


@pytest.mark.asyncio
async def test_successful_delivery_marks_event_delivered(monkeypatch):
    class Response:
        status_code = 202
        text = "accepted"

    class Client:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def post(self, *_args, **_kwargs):
            return Response()

    event_id = uuid.uuid4()
    event = WebhookOutbox(
        event_id=event_id,
        deduplication_key="ticket.raised:INC001",
        event_type="ticket.raised",
        ticket_id="INC001",
        payload={"eventId": str(event_id), "eventType": "ticket.raised"},
        status="pending",
        attempt_count=0,
    )
    monkeypatch.setattr(claims_webhook_service.httpx, "AsyncClient", lambda **_kwargs: Client())
    monkeypatch.setattr(claims_webhook_service.settings, "claims_webhook_secret", "secret")
    monkeypatch.setattr(claims_webhook_service.settings, "claims_webhook_url", "https://claims.example.test")

    await deliver_one(None, event)

    assert event.status == "delivered"
    assert event.attempt_count == 1
    assert event.response_status == 202
