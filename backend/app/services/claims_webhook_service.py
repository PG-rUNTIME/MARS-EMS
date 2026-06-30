import asyncio
import hashlib
import hmac
import json
import logging
import math
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx
from sqlalchemy import String, cast, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.integrations.b2field import b2field_client
from app.models.ambulance import Ambulance
from app.models.assignment import Assignment
from app.models.claim import Claim
from app.models.document import Document
from app.models.hospital import Hospital
from app.models.incident import Incident
from app.models.incident_patient import IncidentPatient
from app.models.inventory_event import InventoryEvent
from app.models.inventory_item import InventoryItem
from app.models.medical_aid_provider import MedicalAidProvider
from app.models.webhook_outbox import WebhookOutbox

logger = logging.getLogger(__name__)
settings = get_settings()


def _iso(value: datetime | None) -> str | None:
    if not value:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc).isoformat()


def _claim_provider(payment_method: str | None, medical_aid_name: str | None) -> str:
    if payment_method == "medical_aid":
        return (medical_aid_name or "medical_aid")[:30].lower().replace(" ", "_")
    return (payment_method or "unassigned")[:30]


async def _patients(db: AsyncSession, incident: Incident) -> list[dict[str, Any]]:
    provider = await db.get(MedicalAidProvider, incident.medical_aid_provider_id) if incident.medical_aid_provider_id else None
    result = [
        {
            "patientNumber": 1,
            "name": incident.patient_name,
            "age": incident.patient_age,
            "gender": incident.patient_gender,
            "payer": {
                "paymentMethod": incident.payment_method,
                "medicalAidProviderId": incident.medical_aid_provider_id,
                "medicalAidProviderName": provider.name if provider else None,
                "membershipNumber": incident.medical_aid_membership or incident.patient_membership,
                "preauthRequired": incident.preauth_required,
                "preauthCode": incident.preauth_code,
            },
        }
    ]
    rows = await db.execute(
        select(IncidentPatient)
        .where(IncidentPatient.incident_id == incident.id)
        .order_by(IncidentPatient.patient_number)
    )
    for patient in rows.scalars().all():
        if patient.patient_number == 1:
            continue
        patient_provider = await db.get(MedicalAidProvider, patient.medical_aid_provider_id) if patient.medical_aid_provider_id else None
        result.append(
            {
                "patientNumber": patient.patient_number,
                "name": patient.name,
                "age": patient.age,
                "gender": patient.gender,
                "payer": {
                    "paymentMethod": patient.payment_method,
                    "medicalAidProviderId": patient.medical_aid_provider_id,
                    "medicalAidProviderName": patient_provider.name if patient_provider else None,
                    "membershipNumber": patient.medical_aid_membership,
                    "preauthRequired": False,
                    "preauthCode": None,
                },
            }
        )
    return result


async def sync_local_claims(db: AsyncSession, incident: Incident, outcome: str | None = None) -> None:
    """Create missing per-patient drafts and apply a terminal outcome idempotently."""
    patients = await _patients(db, incident)
    rows = await db.execute(select(Claim).where(Claim.incident_id == incident.id))
    existing = {claim.patient_number: claim for claim in rows.scalars().all()}
    document_rows = await db.execute(
        select(Document.id).where(Document.incident_id == incident.id, Document.status == "active")
    )
    document_ids = [str(document_id) for document_id in document_rows.scalars().all()]

    for patient in patients:
        number = patient["patientNumber"]
        payer = patient["payer"]
        claim = existing.get(number)
        if claim is None:
            seq = (await db.execute(text("SELECT nextval('claim_id_seq')"))).scalar_one()
            claim = Claim(
                id=f"CLM{seq:03d}",
                incident_id=incident.id,
                patient_number=number,
                patient_name=patient["name"],
                provider=_claim_provider(payer["paymentMethod"], payer["medicalAidProviderName"]),
                membership_number=payer["membershipNumber"],
                preauth_code=payer["preauthCode"],
                amount=None,
                currency="USD",
                status="draft",
                audit_log=[{
                    "time": _iso(datetime.now(timezone.utc)),
                    "action": "Claim created from ticket.raised",
                    "user": "system",
                }],
                tenant_id=incident.tenant_id,
            )
            db.add(claim)
            existing[number] = claim
        else:
            claim.patient_name = patient["name"]
            claim.provider = _claim_provider(payer["paymentMethod"], payer["medicalAidProviderName"])
            claim.membership_number = payer["membershipNumber"]
            claim.preauth_code = payer["preauthCode"]
        claim.documents = document_ids

        if outcome == "cancelled" and claim.status != "cancelled":
            claim.status = "cancelled"
            claim.audit_log = (claim.audit_log or []) + [{
                "time": _iso(datetime.now(timezone.utc)),
                "action": "Claim cancelled from ticket.closed",
                "user": "system",
                "notes": incident.closure_reason,
            }]
        elif outcome == "completed":
            claim.audit_log = (claim.audit_log or []) + [{
                "time": _iso(datetime.now(timezone.utc)),
                "action": "Ticket completed; claim ready for billing review",
                "user": "system",
            }]


async def _ticket_snapshot(db: AsyncSession, incident: Incident) -> dict[str, Any]:
    from_hospital = await db.get(Hospital, incident.transfer_from_hospital_id) if incident.transfer_from_hospital_id else None
    to_hospital = await db.get(Hospital, incident.transfer_to_hospital_id) if incident.transfer_to_hospital_id else None
    patients = await _patients(db, incident)
    return {
        "ticket": {
            "category": incident.incident_category,
            "type": incident.type,
            "priority": incident.priority,
            "status": incident.status,
            "callTime": _iso(incident.call_time),
            "pickup": {
                "lat": incident.location_lat,
                "lng": incident.location_lng,
                "address": incident.location_address,
            },
            "transfer": {
                "fromHospitalId": incident.transfer_from_hospital_id,
                "fromHospitalName": from_hospital.name if from_hospital else None,
                "toHospitalId": incident.transfer_to_hospital_id,
                "toHospitalName": to_hospital.name if to_hospital else None,
                "transferType": incident.transfer_type,
                "bookingDatetime": _iso(incident.booking_datetime),
                "bookingConfirmed": incident.booking_confirmed,
            } if incident.incident_category == "transfer" else None,
            "isMci": incident.is_mci,
            "estimatedPatientCount": incident.mci_estimated_count,
            "knownPatientCount": len(patients),
        },
        "patients": patients,
    }


async def _closed_details(db: AsyncSession, incident: Incident) -> dict[str, Any]:
    ambulance = await db.get(Ambulance, incident.assigned_ambulance_id) if incident.assigned_ambulance_id else None
    assignment_result = await db.execute(
        select(Assignment).where(Assignment.incident_id == incident.id).order_by(Assignment.assigned_at)
    )
    assignments = assignment_result.scalars().all()

    inventory_result = await db.execute(
        select(InventoryEvent, InventoryItem)
        .join(InventoryItem, cast(InventoryItem.id, String) == InventoryEvent.item_id)
        .where(InventoryEvent.incident_id == incident.id, InventoryEvent.event_type == "usage")
    )
    consumables = [
        {
            "itemId": str(item.id),
            "sku": item.sku,
            "name": item.name,
            "quantity": event.quantity,
            "unit": item.unit,
        }
        for event, item in inventory_result.all()
    ]

    document_result = await db.execute(
        select(Document).where(Document.incident_id == incident.id, Document.status == "active")
    )
    documents = [
        {"documentId": str(document.id), "documentType": document.document_type}
        for document in document_result.scalars().all()
    ]

    pcr = incident.patient_care_report or {}
    interventions = pcr.get("treatmentProvided") or pcr.get("interventions") or []
    medications = pcr.get("medicationsAdministered") or pcr.get("medicationsGiven") or []
    if isinstance(medications, str):
        medications = [medications]
    handover = incident.handover or {}
    first_assignment = assignments[0] if assignments else None
    return {
        "closure": {
            "outcome": incident.status,
            "closedAt": _iso(incident.closed_at),
            "reason": incident.closure_reason,
        },
        "service": {
            "ambulance": {
                "id": ambulance.id if ambulance else incident.assigned_ambulance_id,
                "callSign": ambulance.call_sign if ambulance else None,
                "vehicleType": ambulance.type if ambulance else None,
                "vayaTrackerId": ambulance.b2field_tracker_id if ambulance else None,
            },
            "assignedAt": _iso(first_assignment.assigned_at) if first_assignment else None,
            "responseTime": pcr.get("responseTime"),
            "arrivalTime": pcr.get("arrivalTime"),
            "departureTime": pcr.get("departureTime"),
            "hospitalArrivalTime": pcr.get("hospitalArrivalTime"),
            "completedAt": _iso(incident.closed_at),
            "handover": {
                "facility": handover.get("facility"),
                "time": handover.get("handoverTime"),
                "patientDisposition": pcr.get("patientDisposition"),
            },
            "distance": {
                "distanceKm": None,
                "pointCount": 0,
                "source": "pending",
                "manualReviewRequired": True,
                "qualityReason": None,
            },
        },
        "billables": {
            "interventions": interventions,
            "medications": medications,
            "consumables": consumables,
        },
        "documents": documents,
    }


async def enqueue_ticket_event(db: AsyncSession, incident: Incident, event_type: str) -> WebhookOutbox:
    outcome = incident.status if event_type == "ticket.closed" else None
    key = f"{event_type}:{incident.id}" if outcome is None else f"{event_type}:{incident.id}:{outcome}"
    found = (await db.execute(select(WebhookOutbox).where(WebhookOutbox.deduplication_key == key))).scalar_one_or_none()
    if found:
        return found

    event_id = uuid.uuid4()
    occurred_at = incident.closed_at if event_type == "ticket.closed" else incident.created_at
    data = await _ticket_snapshot(db, incident)
    if event_type == "ticket.closed":
        data.update(await _closed_details(db, incident))
    payload = {
        "eventId": str(event_id),
        "eventType": event_type,
        "schemaVersion": "1.0",
        "occurredAt": _iso(occurred_at or datetime.now(timezone.utc)),
        "tenantId": incident.tenant_id,
        "ticketId": incident.id,
        "outcome": outcome,
        "data": data,
    }
    event = WebhookOutbox(
        event_id=event_id,
        deduplication_key=key,
        event_type=event_type,
        ticket_id=incident.id,
        tenant_id=incident.tenant_id,
        payload=payload,
    )
    db.add(event)
    return event


def _haversine_km(a: dict, b: dict) -> float:
    lat1, lon1, lat2, lon2 = map(math.radians, [a["lat"], a["lng"], b["lat"], b["lng"]])
    dlat, dlon = lat2 - lat1, lon2 - lon1
    value = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 6371.0088 * 2 * math.asin(math.sqrt(value))


def _distance_unavailable(event: WebhookOutbox, distance: dict, reason: str, point_count: int = 0) -> None:
    distance.update(
        distanceKm=None,
        pointCount=point_count,
        source="unavailable",
        manualReviewRequired=True,
        qualityReason=reason,
    )
    event.payload = dict(event.payload)


async def enrich_vaya_distance(db: AsyncSession, event: WebhookOutbox) -> None:
    distance = event.payload.get("data", {}).get("service", {}).get("distance")
    if event.event_type != "ticket.closed" or not distance or distance.get("source") != "pending":
        return

    incident = await db.get(Incident, event.ticket_id)
    if not incident or not incident.closed_at:
        _distance_unavailable(event, distance, "missing_closure_time")
        return
    assignments = (await db.execute(
        select(Assignment).where(Assignment.incident_id == incident.id).order_by(Assignment.assigned_at)
    )).scalars().all()
    if not assignments:
        _distance_unavailable(event, distance, "missing_assignment")
        return

    total = 0.0
    points_total = 0
    reason = None
    for index, assignment in enumerate(assignments):
        if not assignment.ambulance_id:
            reason = "missing_ambulance_assignment"
            break
        ambulance = await db.get(Ambulance, assignment.ambulance_id)
        if not ambulance or not ambulance.b2field_tracker_id:
            reason = "missing_tracker_mapping"
            break
        segment_end = assignments[index + 1].assigned_at if index + 1 < len(assignments) else incident.closed_at
        points = await b2field_client.get_tracker_history(
            ambulance.b2field_tracker_id,
            assignment.assigned_at.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S"),
            segment_end.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S"),
        )
        valid = [p for p in points if isinstance(p.get("lat"), (int, float)) and isinstance(p.get("lng"), (int, float))]
        if len(points) >= 1000:
            reason = "track_point_limit_reached"
            break
        if len(valid) < 2:
            reason = "insufficient_track_points"
            break
        total += sum(_haversine_km(valid[i - 1], valid[i]) for i in range(1, len(valid)))
        points_total += len(valid)

    if reason:
        _distance_unavailable(event, distance, reason, points_total)
    else:
        distance.update(distanceKm=round(total, 2), pointCount=points_total, source="vaya_track", manualReviewRequired=False, qualityReason=None)
        event.payload = dict(event.payload)


def serialize_and_sign(payload: dict, secret: str, timestamp: str | None = None) -> tuple[bytes, dict[str, str]]:
    timestamp = timestamp or str(int(datetime.now(timezone.utc).timestamp()))
    raw = json.dumps(payload, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    signature = hmac.new(secret.encode("utf-8"), timestamp.encode("ascii") + b"." + raw, hashlib.sha256).hexdigest()
    return raw, {
        "Content-Type": "application/json",
        "X-MARS-Event-ID": payload["eventId"],
        "X-MARS-Timestamp": timestamp,
        "X-MARS-Signature": f"v1={signature}",
    }


def retry_delay_seconds(attempt_count: int) -> int:
    """Exponential retry delay, capped at 24 hours."""
    return min(86400, 60 * (5 ** max(0, attempt_count - 1)))


async def deliver_one(db: AsyncSession, event: WebhookOutbox) -> None:
    await enrich_vaya_distance(db, event)
    raw, headers = serialize_and_sign(event.payload, settings.claims_webhook_secret)
    event.attempt_count += 1
    try:
        async with httpx.AsyncClient(timeout=settings.claims_webhook_timeout_seconds) as client:
            response = await client.post(settings.claims_webhook_url, content=raw, headers=headers)
        event.response_status = response.status_code
        if 200 <= response.status_code < 300:
            event.status = "delivered"
            event.delivered_at = datetime.now(timezone.utc)
            event.last_error = None
            return
        event.last_error = f"HTTP {response.status_code}: {response.text[:500]}"
    except Exception as exc:
        event.response_status = None
        event.last_error = f"{type(exc).__name__}: {str(exc)[:500]}"

    if event.attempt_count >= settings.claims_webhook_max_attempts:
        event.status = "dead"
    else:
        event.status = "retry"
        delay = retry_delay_seconds(event.attempt_count)
        event.next_attempt_at = datetime.now(timezone.utc) + timedelta(seconds=delay)


async def start_claims_webhook_loop(session_factory) -> None:
    while True:
        try:
            if settings.claims_webhook_enabled and settings.claims_webhook_url and settings.claims_webhook_secret:
                async with session_factory() as db:
                    now = datetime.now(timezone.utc)
                    event = (await db.execute(
                        select(WebhookOutbox)
                        .where(WebhookOutbox.status.in_(["pending", "retry"]), WebhookOutbox.next_attempt_at <= now)
                        .order_by(WebhookOutbox.created_at)
                        .limit(1)
                        .with_for_update(skip_locked=True)
                    )).scalar_one_or_none()
                    if event:
                        await deliver_one(db, event)
                        await db.commit()
            await asyncio.sleep(settings.claims_webhook_poll_seconds)
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("Claims webhook delivery loop failed")
            await asyncio.sleep(settings.claims_webhook_poll_seconds)
