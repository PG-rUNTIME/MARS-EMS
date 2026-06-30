import uuid as _uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import RequireAny, RequireDispatcher, RequireDriver
from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.database import get_db
from app.models.ambulance import Ambulance
from app.models.assignment import Assignment
from app.models.crew import Crew
from app.models.incident import Incident
from app.models.incident_patient import IncidentPatient
from app.models.escalation import Escalation
from app.models.hospital import Hospital
from app.models.medical_aid_provider import MedicalAidProvider
from app.integrations.sms_gateway import sms_gateway
from app.services.escalation_service import escalate_incident
from app.services.claims_webhook_service import enqueue_ticket_event, sync_local_claims
from app.schemas.common import SuccessResponse
from app.schemas.incident import (
    AttachPCRRequest,
    CreateIncidentRequest,
    CreateTransferRequest,
    HandoverRequest,
    IncidentOut,
    PatientRecordIn,
    PatientRecordOut,
    UpdateStatusRequest,
)


class DispatchBody(BaseModel):
    ambulance_id: str
    crew_ids: List[str] = []
    dispatcher_name: str

router = APIRouter()


def _make_id(seq: int) -> str:
    return f"INC{seq:03d}"


def _now_time() -> str:
    return datetime.now(timezone.utc).strftime("%H:%M")


_PRIORITY_MAP = {
    "critical": "critical",
    "urgent": "urgent",
    "high": "high",
    "medium": "medium",
    "low": "low",
    "routine": "low",
}


def _normalize_priority(p: str) -> str:
    return _PRIORITY_MAP.get(p.lower(), "medium")


async def _resolve_medical_aid_name(db: AsyncSession, provider_id: Optional[str]) -> Optional[str]:
    if not provider_id:
        return None
    provider = await db.get(MedicalAidProvider, provider_id)
    return provider.name if provider else None


async def _add_intake_patients(db: AsyncSession, incident: Incident, patients: Optional[list[dict]]) -> None:
    """Persist intake patients 2+, keeping patient 1 in the incident compatibility fields."""
    for number, raw in enumerate((patients or [])[1:], start=2):
        payment_method = raw.get("paymentMethod") or incident.payment_method
        if payment_method not in (None, "cash", "medical_aid"):
            raise ValidationError("Only cash and medical_aid payment methods are supported")
        age = raw.get("age")
        try:
            age = int(age) if age not in (None, "") else None
        except (TypeError, ValueError):
            age = None
        db.add(IncidentPatient(
            incident_id=incident.id,
            patient_number=number,
            name=raw.get("name"),
            age=age,
            gender=raw.get("gender"),
            consciousness=raw.get("consciousness"),
            condition_summary=raw.get("conditionSummary"),
            vitals_notes=raw.get("vitalsNotes"),
            payment_method=payment_method,
            medical_aid_provider_id=raw.get("medicalAidProviderId") or incident.medical_aid_provider_id,
            medical_aid_membership=raw.get("medicalAidMembership"),
        ))


async def _close_incident(
    db: AsyncSession,
    incident: Incident,
    outcome: str,
    actor: str,
    reason: Optional[str] = None,
) -> bool:
    """Apply terminal state, local claims and outbox event in the caller's transaction."""
    if incident.status in ("completed", "cancelled") and incident.closed_at:
        return False
    if outcome == "cancelled" and not (reason or "").strip():
        raise ValidationError("A cancellation reason is required")

    now = datetime.now(timezone.utc)
    incident.status = outcome
    incident.closed_at = now
    incident.closure_reason = reason.strip() if reason else None
    incident.timeline = [
        *(incident.timeline or []),
        {"time": _now_time(), "event": f"Incident {outcome}", "user": actor},
    ]

    assignment_result = await db.execute(
        select(Assignment).where(Assignment.incident_id == incident.id, Assignment.completed_at.is_(None))
    )
    for assignment in assignment_result.scalars().all():
        assignment.completed_at = now

    if incident.assigned_ambulance_id:
        ambulance = await db.get(Ambulance, incident.assigned_ambulance_id)
        if ambulance:
            ambulance.status = "available"
            ambulance.crew = []

    await sync_local_claims(db, incident, outcome=outcome)
    await enqueue_ticket_event(db, incident, "ticket.closed")
    return True


@router.get("", response_model=List[IncidentOut])
async def get_incidents(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    query = (
        select(Incident)
        .where(Incident.tenant_id == current_user.tenant_id)
        .order_by(Incident.call_time.desc())
    )
    if status:
        query = query.where(Incident.status == status)
    if category:
        query = query.where(Incident.incident_category == category)
    result = await db.execute(query)
    incidents_list = result.scalars().all()

    # Batch-resolve medical aid provider names
    map_ids = {i.medical_aid_provider_id for i in incidents_list if i.medical_aid_provider_id}
    medical_aid_map: dict[str, str] = {}
    if map_ids:
        map_res = await db.execute(select(MedicalAidProvider).where(MedicalAidProvider.id.in_(map_ids)))
        for p in map_res.scalars().all():
            medical_aid_map[p.id] = p.name

    # Build callsign lookup for dispatched incidents (one extra query, batch)
    amb_ids = {i.assigned_ambulance_id for i in incidents_list if i.assigned_ambulance_id}
    callsign_map: dict[str, str] = {}
    crew_name_map: dict[str, list[str]] = {}
    if amb_ids:
        amb_res = await db.execute(select(Ambulance).where(Ambulance.id.in_(amb_ids)))
        for a in amb_res.scalars().all():
            callsign_map[a.id] = a.call_sign

    # Build crew name lookup (collect all unique crew IDs across incidents)
    all_crew_ids = {cid for i in incidents_list for cid in (i.crew or [])}
    if all_crew_ids:
        crew_res = await db.execute(select(Crew).where(Crew.id.in_(all_crew_ids)))
        crew_by_id = {c.id: c.name for c in crew_res.scalars().all()}
        for i in incidents_list:
            if i.crew:
                crew_name_map[i.id] = [crew_by_id.get(cid, cid) for cid in i.crew]

    return [
        IncidentOut.from_orm(
            i,
            ambulance_callsign=callsign_map.get(i.assigned_ambulance_id) if i.assigned_ambulance_id else None,
            crew_names=crew_name_map.get(i.id),
            medical_aid_name=medical_aid_map.get(i.medical_aid_provider_id) if i.medical_aid_provider_id else None,
        )
        for i in incidents_list
    ]


@router.get("/{incident_id}", response_model=IncidentOut)
async def get_incident(
    incident_id: str,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Incident).where(Incident.id == incident_id))
    inc = result.scalar_one_or_none()
    if not inc:
        raise NotFoundError("Incident")
    medical_aid_name = await _resolve_medical_aid_name(db, inc.medical_aid_provider_id)
    return IncidentOut.from_orm(inc, medical_aid_name=medical_aid_name)


@router.post("", response_model=IncidentOut, status_code=201)
async def create_incident(
    body: CreateIncidentRequest,
    current_user=RequireDispatcher,
    db: AsyncSession = Depends(get_db),
):
    # Generate next incident ID using a PostgreSQL sequence (race-condition safe)
    seq_result = await db.execute(text("SELECT nextval('incident_id_seq')"))
    seq = seq_result.scalar_one()
    incident_id = _make_id(seq)

    timeline = [{"time": _now_time(), "event": "Call received", "user": current_user.name}]

    incident = Incident(
        id=incident_id,
        status="incoming",
        priority=_normalize_priority(body.priority),
        type=body.type,
        location_lat=body.location.lat,
        location_lng=body.location.lng,
        location_address=body.location.address,
        patient_name=body.patientInfo.name,
        patient_age=body.patientInfo.age,
        patient_gender=body.patientInfo.gender,
        patient_membership=body.patientInfo.membership,
        description=body.description,
        notes=body.notes,
        timeline=timeline,
        caller_name=body.caller.get("name") if body.caller else None,
        caller_phone=body.caller.get("phone") if body.caller else None,
        caller_anonymous=body.callerAnonymous,
        caller_phone_unavailable_reason=body.callerPhoneUnavailableReason,
        payment_method=body.paymentMethod,
        medical_aid_provider_id=body.medicalAidProviderId,
        medical_aid_membership=body.medicalAidMembership,
        police_required=body.policeRequired,
        fire_required=body.fireRequired,
        preauth_required=body.preauthRequired,
        preauth_code=body.preauthCode,
        is_mci=body.isMci,
        mci_estimated_count=body.mciEstimatedCount,
        mci_triage_categories=body.mciTriageCategories,
        tenant_id=current_user.tenant_id,
        created_by=current_user.id,
    )
    db.add(incident)
    await db.flush()
    await _add_intake_patients(db, incident, body.patients)
    await db.flush()
    await sync_local_claims(db, incident, outcome=incident.status if incident.status in ("completed", "cancelled") else None)
    await enqueue_ticket_event(db, incident, "ticket.raised")
    await db.commit()
    await db.refresh(incident)
    medical_aid_name = await _resolve_medical_aid_name(db, body.medicalAidProviderId)
    return IncidentOut.from_orm(incident, medical_aid_name=medical_aid_name)


@router.post("/{incident_id}/status", response_model=IncidentOut)
async def update_status(
    incident_id: str,
    body: UpdateStatusRequest,
    current_user=RequireDriver,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Incident).where(Incident.id == incident_id))
    inc = result.scalar_one_or_none()
    if not inc:
        raise NotFoundError("Incident")

    valid_statuses = {"incoming", "dispatched", "en_route", "on_scene", "transporting", "at_hospital", "completed", "cancelled"}
    if body.status not in valid_statuses:
        raise ValidationError(f"Invalid incident status: {body.status}")
    if body.status in ("completed", "cancelled"):
        await _close_incident(db, inc, body.status, body.user, body.reason)
    else:
        if inc.status in ("completed", "cancelled"):
            raise ConflictError("A closed incident cannot return to an active status")
        inc.status = body.status
        inc.timeline = [
            *(inc.timeline or []),
            {"time": _now_time(), "event": f"Status changed to {body.status}", "user": body.user},
        ]

    await db.commit()
    await db.refresh(inc)
    return IncidentOut.from_orm(inc)


@router.post("/{incident_id}/pcr", response_model=SuccessResponse)
async def attach_pcr(
    incident_id: str,
    body: AttachPCRRequest,
    current_user=RequireDriver,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Incident).where(Incident.id == incident_id))
    inc = result.scalar_one_or_none()
    if not inc:
        raise NotFoundError("Incident")

    pcr_data = body.model_dump(exclude_none=True)
    inc.patient_care_report = pcr_data
    inc.timeline = [
        *(inc.timeline or []),
        {"time": _now_time(), "event": "Patient care report submitted", "user": current_user.name},
    ]
    await _close_incident(db, inc, "completed", "System")

    await db.commit()
    return SuccessResponse(success=True)


@router.post("/{incident_id}/handover", response_model=IncidentOut)
async def complete_handover(
    incident_id: str,
    body: HandoverRequest,
    current_user=RequireDriver,
    db: AsyncSession = Depends(get_db),
):
    """Record patient handover at hospital — sets status to at_hospital."""
    result = await db.execute(select(Incident).where(Incident.id == incident_id))
    inc = result.scalar_one_or_none()
    if not inc:
        raise NotFoundError("Incident")

    handover_data = body.model_dump(exclude_none=True)
    inc.handover = handover_data
    inc.status = "at_hospital"
    inc.timeline = [
        *(inc.timeline or []),
        {
            "time": body.handoverTime or _now_time(),
            "event": f"Patient handed over to {body.receivingClinician} at {body.facility}",
            "user": body.driverName or current_user.name,
        },
    ]
    await db.commit()
    await db.refresh(inc)
    return IncidentOut.from_orm(inc)


@router.post("/{incident_id}/dispatch", response_model=IncidentOut)
async def dispatch_ambulance(
    incident_id: str,
    body: DispatchBody,
    current_user=RequireDispatcher,
    db: AsyncSession = Depends(get_db),
):
    """Core dispatch action — atomic: incident + ambulance updated in one transaction."""
    inc_result = await db.execute(select(Incident).where(Incident.id == incident_id))
    inc = inc_result.scalar_one_or_none()
    if not inc:
        raise NotFoundError("Incident")
    if inc.status not in ("incoming",):
        raise ConflictError(f"Incident is already {inc.status} — cannot dispatch again")

    amb_result = await db.execute(select(Ambulance).where(Ambulance.id == body.ambulance_id))
    amb = amb_result.scalar_one_or_none()
    if not amb:
        raise NotFoundError("Ambulance")
    if amb.status != "available":
        raise ConflictError(f"Ambulance {amb.call_sign} is currently {amb.status}")

    t = _now_time()
    inc.status = "dispatched"
    inc.assigned_ambulance_id = amb.id
    inc.crew = body.crew_ids
    inc.timeline = [
        *(inc.timeline or []),
        {"time": t, "event": f"Ambulance {amb.call_sign} dispatched", "user": body.dispatcher_name},
    ]

    amb.status = "dispatched"
    amb.crew = body.crew_ids

    # Record the assignment
    assignment = Assignment(
        incident_id=incident_id,
        ambulance_id=body.ambulance_id,
        crew_ids=body.crew_ids,
        dispatcher_id=current_user.id,
    )
    db.add(assignment)

    await db.commit()
    await db.refresh(inc)

    # Resolve crew names + send SMS
    crew_names: List[str] = []
    if body.crew_ids:
        crew_result = await db.execute(select(Crew).where(Crew.id.in_(body.crew_ids)))
        for crew_member in crew_result.scalars().all():
            crew_names.append(crew_member.name)
            if crew_member.phone:
                await sms_gateway.notify_crew_dispatch(
                    crew_member.phone,
                    incident_id,
                    inc.location_address,
                )

    return IncidentOut.from_orm(inc, ambulance_callsign=amb.call_sign, crew_names=crew_names)


@router.post("/{incident_id}/reassign", response_model=IncidentOut)
async def reassign_ambulance(
    incident_id: str,
    body: DispatchBody,
    current_user=RequireDispatcher,
    db: AsyncSession = Depends(get_db),
):
    """Reassign to a different ambulance mid-response (e.g. breakdown).
    Allowed when incident is dispatched, en_route, or on_scene.
    Releases the previous ambulance back to available."""
    inc_result = await db.execute(select(Incident).where(Incident.id == incident_id))
    inc = inc_result.scalar_one_or_none()
    if not inc:
        raise NotFoundError("Incident")

    allowed_statuses = ("dispatched", "en_route", "on_scene")
    if inc.status not in allowed_statuses:
        raise ConflictError(f"Cannot reassign — incident is {inc.status}")

    # Release previous ambulance back to available
    if inc.assigned_ambulance_id:
        prev_amb_result = await db.execute(
            select(Ambulance).where(Ambulance.id == inc.assigned_ambulance_id)
        )
        prev_amb = prev_amb_result.scalar_one_or_none()
        if prev_amb:
            prev_amb.status = "available"
            prev_amb.crew = []

    # Assign new ambulance
    amb_result = await db.execute(select(Ambulance).where(Ambulance.id == body.ambulance_id))
    amb = amb_result.scalar_one_or_none()
    if not amb:
        raise NotFoundError("Ambulance")
    if amb.status != "available":
        raise ConflictError(f"Ambulance {amb.call_sign} is currently {amb.status}")

    t = _now_time()
    inc.assigned_ambulance_id = amb.id
    inc.crew = body.crew_ids
    inc.status = "dispatched"
    inc.timeline = [
        *(inc.timeline or []),
        {"time": t, "event": f"Reassigned to {amb.call_sign}", "user": body.dispatcher_name},
    ]
    amb.status = "dispatched"
    amb.crew = body.crew_ids

    assignment = Assignment(
        incident_id=incident_id,
        ambulance_id=body.ambulance_id,
        crew_ids=body.crew_ids,
        dispatcher_id=current_user.id,
    )
    db.add(assignment)
    await db.commit()
    await db.refresh(inc)

    crew_names: List[str] = []
    if body.crew_ids:
        crew_result = await db.execute(select(Crew).where(Crew.id.in_(body.crew_ids)))
        for crew_member in crew_result.scalars().all():
            crew_names.append(crew_member.name)
            if crew_member.phone:
                await sms_gateway.notify_crew_dispatch(
                    crew_member.phone, incident_id, inc.location_address
                )

    return IncidentOut.from_orm(inc, ambulance_callsign=amb.call_sign, crew_names=crew_names)


class EscalateBody(BaseModel):
    escalated_to: str  # 'supervisor' | 'police' | 'fire'
    reason: str


class EscalationOut(BaseModel):
    id: str
    incident_id: str
    escalated_to: str
    contact: Optional[str] = None
    reason: str
    notified_at: str
    notes: Optional[str] = None


@router.post("/{incident_id}/escalate", response_model=EscalationOut, status_code=201)
async def escalate(
    incident_id: str,
    body: EscalateBody,
    current_user=RequireDispatcher,
    db: AsyncSession = Depends(get_db),
):
    """Manually escalate an incident to supervisor, police, or fire brigade."""
    result = await db.execute(select(Incident).where(Incident.id == incident_id))
    if not result.scalar_one_or_none():
        raise NotFoundError("Incident")

    esc = await escalate_incident(
        session=db,
        incident_id=incident_id,
        escalated_to=body.escalated_to,
        reason=body.reason,
        created_by_id=current_user.id,
    )
    return EscalationOut(
        id=str(esc.id),
        incident_id=esc.incident_id,
        escalated_to=esc.escalated_to,
        contact=esc.contact,
        reason=esc.reason,
        notified_at=esc.notified_at.isoformat(),
        notes=esc.notes,
    )


@router.get("/{incident_id}/escalations", response_model=List[EscalationOut])
async def get_escalations(
    incident_id: str,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    """Get all escalation records for an incident."""
    result = await db.execute(
        select(Escalation)
        .where(Escalation.incident_id == incident_id)
        .order_by(Escalation.notified_at.desc())
    )
    return [
        EscalationOut(
            id=str(e.id),
            incident_id=e.incident_id,
            escalated_to=e.escalated_to,
            contact=e.contact,
            reason=e.reason,
            notified_at=e.notified_at.isoformat(),
            notes=e.notes,
        )
        for e in result.scalars().all()
    ]


# ---------------------------------------------------------------------------
# Patient sub-records (multi-casualty support)
# ---------------------------------------------------------------------------

@router.get("/{incident_id}/patients", response_model=List[PatientRecordOut])
async def list_patients(
    incident_id: str,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    """List all patient records for an incident."""
    result = await db.execute(
        select(IncidentPatient)
        .where(IncidentPatient.incident_id == incident_id)
        .order_by(IncidentPatient.patient_number)
    )
    return [PatientRecordOut.from_orm(p) for p in result.scalars().all()]


@router.post("/{incident_id}/patients", response_model=PatientRecordOut, status_code=201)
async def add_patient(
    incident_id: str,
    body: PatientRecordIn,
    current_user=RequireDispatcher,
    db: AsyncSession = Depends(get_db),
):
    """Add a patient sub-record to a multi-casualty incident."""
    inc_result = await db.execute(select(Incident).where(Incident.id == incident_id))
    incident = inc_result.scalar_one_or_none()
    if not incident:
        raise NotFoundError("Incident")
    if body.patientNumber < 2:
        raise ValidationError("Additional patients must use patientNumber 2 or greater")
    duplicate = (await db.execute(select(IncidentPatient).where(
        IncidentPatient.incident_id == incident_id,
        IncidentPatient.patient_number == body.patientNumber,
    ))).scalar_one_or_none()
    if duplicate:
        raise ConflictError(f"Patient number {body.patientNumber} already exists")

    patient = IncidentPatient(
        incident_id=incident_id,
        patient_number=body.patientNumber,
        name=body.name,
        age=body.age,
        gender=body.gender,
        consciousness=body.consciousness,
        condition_summary=body.conditionSummary,
        vitals_notes=body.vitalsNotes,
        payment_method=body.paymentMethod,
        medical_aid_provider_id=body.medicalAidProviderId,
        medical_aid_membership=body.medicalAidMembership,
    )
    db.add(patient)
    await db.flush()
    await sync_local_claims(db, incident, outcome=incident.status if incident.status in ("completed", "cancelled") else None)
    await db.commit()
    await db.refresh(patient)
    return PatientRecordOut.from_orm(patient)


@router.put("/{incident_id}/patients/{patient_id}", response_model=PatientRecordOut)
async def update_patient(
    incident_id: str,
    patient_id: str,
    body: PatientRecordIn,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    """Update a patient sub-record (driver updates vitals on-scene)."""
    result = await db.execute(
        select(IncidentPatient).where(
            IncidentPatient.id == _uuid.UUID(patient_id),
            IncidentPatient.incident_id == incident_id,
        )
    )
    patient = result.scalar_one_or_none()
    if not patient:
        raise NotFoundError("Patient record")

    if body.name is not None:
        patient.name = body.name
    if body.age is not None:
        patient.age = body.age
    if body.gender is not None:
        patient.gender = body.gender
    if body.consciousness is not None:
        patient.consciousness = body.consciousness
    if body.conditionSummary is not None:
        patient.condition_summary = body.conditionSummary
    if body.vitalsNotes is not None:
        patient.vitals_notes = body.vitalsNotes
    if body.paymentMethod is not None:
        patient.payment_method = body.paymentMethod
    if body.medicalAidProviderId is not None:
        patient.medical_aid_provider_id = body.medicalAidProviderId
    if body.medicalAidMembership is not None:
        patient.medical_aid_membership = body.medicalAidMembership

    incident = await db.get(Incident, incident_id)
    if incident:
        await sync_local_claims(db, incident, outcome=incident.status if incident.status in ("completed", "cancelled") else None)
    await db.commit()
    await db.refresh(patient)
    return PatientRecordOut.from_orm(patient)


# ---------------------------------------------------------------------------
# Transfer workflow
# ---------------------------------------------------------------------------

@router.post("/transfer", response_model=IncidentOut, status_code=201)
async def create_transfer(
    body: CreateTransferRequest,
    current_user=RequireDispatcher,
    db: AsyncSession = Depends(get_db),
):
    """Create a patient-transfer ticket (separate from emergency incidents)."""
    seq_result = await db.execute(text("SELECT nextval('incident_id_seq')"))
    seq = seq_result.scalar_one()
    incident_id = _make_id(seq)

    timeline = [{"time": _now_time(), "event": "Transfer request logged", "user": current_user.name}]

    # Parse optional ISO booking datetime
    booking_dt = None
    if body.bookingDatetime:
        try:
            booking_dt = datetime.fromisoformat(body.bookingDatetime)
        except ValueError:
            booking_dt = None

    incident = Incident(
        id=incident_id,
        status="incoming",
        priority=_normalize_priority(body.priority),
        type=body.type or "Patient Transfer",
        incident_category="transfer",
        location_lat=body.location.lat,
        location_lng=body.location.lng,
        location_address=body.location.address,
        patient_name=body.patientInfo.name,
        patient_age=body.patientInfo.age,
        patient_gender=body.patientInfo.gender,
        patient_membership=body.patientInfo.membership,
        description=body.description,
        notes=body.notes,
        timeline=timeline,
        caller_name=body.caller.get("name") if body.caller else None,
        caller_phone=body.caller.get("phone") if body.caller else None,
        caller_anonymous=body.callerAnonymous,
        caller_phone_unavailable_reason=body.callerPhoneUnavailableReason,
        payment_method=body.paymentMethod,
        medical_aid_provider_id=body.medicalAidProviderId,
        medical_aid_membership=body.medicalAidMembership,
        police_required=body.policeRequired,
        fire_required=body.fireRequired,
        preauth_required=body.preauthRequired,
        preauth_code=body.preauthCode,
        is_mci=body.isMci,
        mci_estimated_count=body.mciEstimatedCount,
        mci_triage_categories=body.mciTriageCategories,
        transfer_from_hospital_id=body.transferFromHospitalId,
        transfer_to_hospital_id=body.transferToHospitalId,
        transfer_type=body.transferType,
        booking_datetime=booking_dt,
        booking_confirmed=body.bookingConfirmed,
        booking_confirmed_by=body.bookingConfirmedBy,
        tenant_id=current_user.tenant_id,
        created_by=current_user.id,
    )
    db.add(incident)
    await db.flush()
    await _add_intake_patients(db, incident, body.patients)
    await db.flush()
    await sync_local_claims(db, incident)
    await enqueue_ticket_event(db, incident, "ticket.raised")
    await db.commit()
    await db.refresh(incident)

    # Resolve hospital names for response
    from_hospital_name: Optional[str] = None
    to_hospital_name: Optional[str] = None
    if body.transferFromHospitalId:
        h = await db.get(Hospital, body.transferFromHospitalId)
        if h:
            from_hospital_name = h.name
    if body.transferToHospitalId:
        h = await db.get(Hospital, body.transferToHospitalId)
        if h:
            to_hospital_name = h.name

    out = IncidentOut.from_orm(incident)
    out.transferFromHospital = from_hospital_name
    out.transferToHospital = to_hospital_name
    return out


@router.post("/{incident_id}/verify-membership")
async def verify_membership(
    incident_id: str,
    current_user=RequireDispatcher,
    db: AsyncSession = Depends(get_db),
):
    """Verify a Health263 membership number for the patient on this incident."""
    result = await db.execute(select(Incident).where(Incident.id == incident_id))
    inc = result.scalar_one_or_none()
    if not inc:
        raise NotFoundError("Incident")

    membership = inc.medical_aid_membership
    if not membership:
        return {"verified": False, "error": "No membership number on this incident"}

    from app.integrations.health263 import health263_client
    return await health263_client.verify_membership(membership)
