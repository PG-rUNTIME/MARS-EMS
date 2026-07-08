"""Tests for MARS EMS dispatcher webhook integration."""

import hashlib
import hmac
import json
import time
import uuid

from django.test import Client, TestCase
from django.utils import timezone

from api.models import Claim, WebhookEvent
from integrations.dispatcher_module.signature import SignatureError, verify_mars_signature


def _sign(body: bytes, secret: str) -> tuple[str, str]:
    ts = str(int(time.time()))
    sig = hmac.new(secret.encode(), ts.encode() + b"." + body, hashlib.sha256).hexdigest()
    return ts, f"v1={sig}"


SAMPLE_RAISED = {
    "eventId": str(uuid.uuid4()),
    "eventType": "ticket.raised",
    "schemaVersion": "1.0",
    "occurredAt": timezone.now().isoformat(),
    "tenantId": "MARS-001",
    "ticketId": "INC999",
    "outcome": None,
    "data": {
        "ticket": {
            "category": "emergency",
            "type": "Medical",
            "priority": "high",
            "status": "incoming",
            "callTime": "2026-07-05T10:00:00+00:00",
            "pickup": {"lat": -17.8, "lng": 31.0, "address": "Harare CBD"},
        },
        "patients": [{
            "patientNumber": 1,
            "name": "Test Patient",
            "payer": {
                "paymentMethod": "medical_aid",
                "medicalAidProviderName": "CIMAS",
                "membershipNumber": "CIM-12345",
                "preauthCode": "PA-001",
            },
        }],
    },
}


class SignatureTests(TestCase):
    def test_accepts_valid_signature(self):
        secret = "test-secret"
        body = json.dumps(SAMPLE_RAISED, separators=(",", ":")).encode()
        ts, sig = _sign(body, secret)
        verify_mars_signature(body, ts, sig, secret)

    def test_rejects_bad_secret(self):
        body = json.dumps(SAMPLE_RAISED).encode()
        ts, sig = _sign(body, "right-secret")
        with self.assertRaises(SignatureError):
            verify_mars_signature(body, ts, sig, "wrong-secret")


class WebhookViewTests(TestCase):
    def setUp(self):
        self.client = Client()

    def test_webhook_creates_claim(self):
        import os
        os.environ["MARS_WEBHOOK_SECRET"] = "test-secret"
        body = json.dumps(SAMPLE_RAISED, separators=(",", ":")).encode()
        ts, sig = _sign(body, "test-secret")

        response = self.client.post(
            "/api/webhooks/mars",
            data=body,
            content_type="application/json",
            HTTP_X_MARS_TIMESTAMP=ts,
            HTTP_X_MARS_SIGNATURE=sig,
        )

        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertTrue(data["success"])
        self.assertFalse(data["duplicate"])
        self.assertEqual(len(data["claims"]), 1)

        claim = Claim.objects.get(incident_id="INC999")
        self.assertEqual(claim.patient_name, "Test Patient")
        self.assertEqual(claim.medical_aid_number, "CIM-12345")
        self.assertEqual(WebhookEvent.objects.filter(ticket_id="INC999").count(), 1)

    def test_webhook_deduplicates(self):
        import os
        os.environ["MARS_WEBHOOK_SECRET"] = "test-secret"
        body = json.dumps(SAMPLE_RAISED, separators=(",", ":")).encode()
        ts, sig = _sign(body, "test-secret")
        headers = {"HTTP_X_MARS_TIMESTAMP": ts, "HTTP_X_MARS_SIGNATURE": sig}

        first = self.client.post("/api/webhooks/mars", data=body, content_type="application/json", **headers)
        second = self.client.post("/api/webhooks/mars", data=body, content_type="application/json", **headers)

        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200)
        self.assertTrue(second.json()["duplicate"])
        self.assertEqual(WebhookEvent.objects.count(), 1)
