"""
Dispatch router — the core action of the EMS platform.

POST /api/v1/dispatch/{incident_id}
  - Assigns an ambulance to an incident
  - Updates incident status → dispatched
  - Updates ambulance status → dispatched
  - Appends timeline entry
  All in a single atomic DB transaction.
"""
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import RequireAny
from app.core.exceptions import NotFoundError, ConflictError
from app.database import get_db
from app.models.ambulance import Ambulance
from app.models.incident import Incident
from app.schemas.incident import IncidentOut

router = APIRouter()


class DispatchRequest:
    def __init__(self, ambulance_id: str, crew_ids: List[str], dispatcher_name: str):
        self.ambulance_id = ambulance_id
        self.crew_ids = crew_ids
        self.dispatcher_name = dispatcher_name


from pydantic import BaseModel


class DispatchBody(BaseModel):
    ambulance_id: str
    crew_ids: List[str] = []
    dispatcher_name: str


def _now_time() -> str:
    return datetime.now(timezone.utc).strftime("%H:%M")


@router.post("/{incident_id}", response_model=IncidentOut)
async def dispatch_ambulance(
    incident_id: str,
    body: DispatchBody,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    # Load incident
    inc_result = await db.execute(select(Incident).where(Incident.id == incident_id))
    inc = inc_result.scalar_one_or_none()
    if not inc:
        raise NotFoundError("Incident")

    if inc.status == "completed" or inc.status == "cancelled":
        raise ConflictError(f"Cannot dispatch to a {inc.status} incident")

    # Load ambulance
    amb_result = await db.execute(select(Ambulance).where(Ambulance.id == body.ambulance_id))
    amb = amb_result.scalar_one_or_none()
    if not amb:
        raise NotFoundError("Ambulance")

    if amb.status not in ("available",):
        raise ConflictError(f"Ambulance {amb.call_sign} is currently {amb.status}")

    # Atomic update
    t = _now_time()
    inc.status = "dispatched"
    inc.assigned_ambulance_id = amb.id
    inc.crew = body.crew_ids
    inc.timeline = [
        *(inc.timeline or []),
        {
            "time": t,
            "event": f"Ambulance {amb.call_sign} dispatched",
            "user": body.dispatcher_name,
        },
    ]

    amb.status = "dispatched"
    amb.crew = body.crew_ids

    await db.commit()
    await db.refresh(inc)
    return IncidentOut.from_orm(inc)
