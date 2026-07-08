"""Tests for creating a new callsheet from the MARS EMS dispatcher."""

from __future__ import annotations

import os

import bcrypt
import jwt
from django.conf import settings
from django.test import Client, TestCase
from django.utils import timezone

from api.models import Claim, MarsUser, Notification, WebhookEvent

from .helpers import build_ticket_raised_payload, post_signed_webhook


class CreateCallsheetTests(TestCase):
    """ticket.raised webhook should create a callsheet claim + dispatch notification."""

    def setUp(self):
        os.environ["MARS_WEBHOOK_SECRET"] = "test-secret"
        self.client = Client()
        self.ticket_id = "INC-TEST-001"
        self.payload = build_ticket_raised_payload(
            ticket_id=self.ticket_id,
            patient_name="Tendai Chikwanda",
            membership_number="PSM-112233",
            provider_name="PSMAS",
            address="Borrowdale Road, Harare",
        )

        password_hash = bcrypt.hashpw(b"admin123", bcrypt.gensalt()).decode()
        self.user = MarsUser.objects.create(
            id="test-admin",
            email="admin@mars.co.zw",
            password=password_hash,
            display_name="Test Admin",
            role="admin",
            created_at=timezone.now(),
        )
        token = jwt.encode(
            {"id": self.user.id, "email": self.user.email, "role": self.user.role},
            settings.JWT_SECRET,
            algorithm="HS256",
        )
        if isinstance(token, bytes):
            token = token.decode("utf-8")
        self.auth_header = {"HTTP_AUTHORIZATION": f"Bearer {token}"}

    def test_create_new_callsheet_creates_claim_and_notification(self):
        response = post_signed_webhook(self.client, self.payload)

        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertTrue(body["success"])
        self.assertFalse(body["duplicate"])
        self.assertEqual(len(body["claims"]), 1)

        claim = Claim.objects.get(incident_id=self.ticket_id)
        self.assertEqual(claim.call_sheet_number, self.ticket_id)
        self.assertEqual(claim.patient_name, "Tendai Chikwanda")
        self.assertEqual(claim.medical_aid_number, "PSM-112233")
        self.assertEqual(claim.caller_info, "PSMAS")
        self.assertEqual(claim.location, "Borrowdale Road, Harare")
        self.assertEqual(claim.status, "Pending")
        self.assertEqual(claim.patient_number, 1)

        notification = Notification.objects.get(incident_id=self.ticket_id)
        self.assertEqual(notification.call_sheet_number, self.ticket_id)
        self.assertEqual(notification.patient_name, "Tendai Chikwanda")
        self.assertEqual(notification.source_module, "Dispatch")
        self.assertEqual(notification.status, "new")

        event = WebhookEvent.objects.get(ticket_id=self.ticket_id)
        self.assertEqual(event.event_type, "ticket.raised")
        self.assertEqual(str(event.event_id), self.payload["eventId"])

    def test_callsheet_detail_available_for_claim_intake(self):
        post_signed_webhook(self.client, self.payload)

        response = self.client.get(
            f"/api/integrations/dispatcher/tickets/{self.ticket_id}",
            **self.auth_header,
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["ticketId"], self.ticket_id)
        self.assertEqual(data["claimCount"], 1)

        claim = data["claims"][0]
        self.assertEqual(claim["callSheetNumber"], self.ticket_id)
        self.assertEqual(claim["incidentId"], self.ticket_id)
        self.assertEqual(claim["patientName"], "Tendai Chikwanda")
        self.assertEqual(claim["medicalAidNumber"], "PSM-112233")
        self.assertEqual(claim["location"], "Borrowdale Road, Harare")

        dispatcher = claim["dispatcher"]
        self.assertEqual(dispatcher["ticketId"], self.ticket_id)
        self.assertEqual(dispatcher["latestEventType"], "ticket.raised")
        self.assertEqual(len(dispatcher["patients"]), 1)
        self.assertEqual(dispatcher["patients"][0]["name"], "Tendai Chikwanda")
        self.assertEqual(dispatcher["ticket"]["pickup"]["address"], "Borrowdale Road, Harare")

    def test_second_callsheet_for_different_ticket_is_independent(self):
        first = build_ticket_raised_payload(ticket_id="INC-CS-100", patient_name="Patient A")
        second = build_ticket_raised_payload(ticket_id="INC-CS-200", patient_name="Patient B")

        r1 = post_signed_webhook(self.client, first)
        r2 = post_signed_webhook(self.client, second)

        self.assertEqual(r1.status_code, 201)
        self.assertEqual(r2.status_code, 201)
        self.assertEqual(Claim.objects.count(), 2)
        self.assertEqual(Notification.objects.count(), 2)
        self.assertEqual(WebhookEvent.objects.count(), 2)

        self.assertEqual(
            Claim.objects.get(incident_id="INC-CS-100").patient_name,
            "Patient A",
        )
        self.assertEqual(
            Claim.objects.get(incident_id="INC-CS-200").patient_name,
            "Patient B",
        )
