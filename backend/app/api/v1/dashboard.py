from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import RequireAny
from app.database import get_db
from app.models.ambulance import Ambulance
from app.models.claim import Claim
from app.models.incident import Incident

router = APIRouter()


class DashboardStats(BaseModel):
    activeIncidents: int
    availableAmbulances: int
    claimsPending: int
    claimsThisWeek: int
    totalIncidentsToday: int
    dispatchedAmbulances: int


@router.get("/stats", response_model=DashboardStats)
async def get_dashboard_stats(
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    from datetime import datetime, timezone, timedelta
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)

    active_result = await db.execute(
        select(func.count(Incident.id)).where(
            Incident.tenant_id == current_user.tenant_id,
            Incident.status.in_(["incoming", "dispatched", "en_route", "on_scene", "transporting"]),
        )
    )
    active_incidents = active_result.scalar() or 0

    today_result = await db.execute(
        select(func.count(Incident.id)).where(
            Incident.tenant_id == current_user.tenant_id,
            Incident.call_time >= today_start,
        )
    )
    today_incidents = today_result.scalar() or 0

    available_result = await db.execute(
        select(func.count(Ambulance.id)).where(
            Ambulance.tenant_id == current_user.tenant_id,
            Ambulance.status == "available",
        )
    )
    available_ambs = available_result.scalar() or 0

    dispatched_result = await db.execute(
        select(func.count(Ambulance.id)).where(
            Ambulance.tenant_id == current_user.tenant_id,
            Ambulance.status.in_(["dispatched", "on_scene", "transporting"]),
        )
    )
    dispatched_ambs = dispatched_result.scalar() or 0

    # Claims — graceful if table doesn't exist yet
    try:
        pending_result = await db.execute(
            select(func.count(Claim.id)).where(
                Claim.tenant_id == current_user.tenant_id,
                Claim.status.in_(["submitted", "pending"]),
            )
        )
        claims_pending = pending_result.scalar() or 0

        week_claims_result = await db.execute(
            select(func.count(Claim.id)).where(
                Claim.tenant_id == current_user.tenant_id,
                Claim.created_at >= week_ago,
            )
        )
        claims_week = week_claims_result.scalar() or 0
    except Exception:
        claims_pending = 0
        claims_week = 0

    return DashboardStats(
        activeIncidents=active_incidents,
        availableAmbulances=available_ambs,
        claimsPending=claims_pending,
        claimsThisWeek=claims_week,
        totalIncidentsToday=today_incidents,
        dispatchedAmbulances=dispatched_ambs,
    )
