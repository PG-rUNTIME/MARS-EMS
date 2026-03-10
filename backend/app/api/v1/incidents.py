from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import RequireAny, RequireDispatcher, RequireDriver
from app.core.exceptions import ConflictError, NotFoundError
from app.database import get_db
from app.models.ambulance import Ambulance
from app.models.assignment import Assignment
from app.models.crew import Crew
from app.models.incident import Incident
from app.models.escalation import Escalation
from app.integrations.sms_gateway import sms_gateway
from app.services.escalation_service import escalate_incident
from app.schemas.common import SuccessResponse
from app.schemas.incident import (
    AttachPCRRequest,
    CreateIncidentRequest,
    HandoverRequest,
    IncidentOut,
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


@router.get("", response_model=List[IncidentOut])
async def get_incidents(
    status: Optional[str] = Query(None),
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
    result = await db.execute(query)
    incidents_list = result.scalars().all()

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
    return IncidentOut.from_orm(inc)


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
        tenant_id=current_user.tenant_id,
        created_by=current_user.id,
    )
    db.add(incident)
    await db.commit()
    await db.refresh(incident)
    return IncidentOut.from_orm(incident)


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

    inc.status = body.status
    inc.timeline = [
        *(inc.timeline or []),
        {"time": _now_time(), "event": f"Status changed to {body.status}", "user": body.user},
    ]

    # When incident reaches a terminal state, release the ambulance
    if body.status in ("completed", "cancelled") and inc.assigned_ambulance_id:
        amb_result = await db.execute(select(Ambulance).where(Ambulance.id == inc.assigned_ambulance_id))
        amb = amb_result.scalar_one_or_none()
        if amb:
            amb.status = "available"
            amb.crew = []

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
    inc.status = "completed"
    inc.timeline = [
        *(inc.timeline or []),
        {"time": _now_time(), "event": "Patient care report submitted", "user": current_user.name},
        {"time": _now_time(), "event": "Incident completed", "user": "System"},
    ]

    # Release ambulance back to available
    if inc.assigned_ambulance_id:
        amb_result = await db.execute(select(Ambulance).where(Ambulance.id == inc.assigned_ambulance_id))
        amb = amb_result.scalar_one_or_none()
        if amb:
            amb.status = "available"
            amb.crew = []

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
