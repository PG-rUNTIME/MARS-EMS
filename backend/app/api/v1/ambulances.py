import math
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import RequireAny, RequireDispatcher
from app.core.exceptions import NotFoundError
from app.database import get_db
from app.integrations.b2field import b2field_client
from app.models.ambulance import Ambulance
from app.models.gps_tracking import GpsTracking
from app.schemas.ambulance import AmbulanceOut, AmbulanceStatusUpdate, AssignCrewRequest

router = APIRouter()

GPS_STALE_MINUTES = 5  # GPS fix older than this is considered stale


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Haversine distance in km between two lat/lng points."""
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


class AmbulanceLocationOut(BaseModel):
    ambulanceId: str
    callSign: str
    lat: float
    lng: float
    speed: Optional[float] = None
    heading: Optional[float] = None
    lastUpdated: Optional[str] = None


class AmbulanceRecommendationOut(BaseModel):
    id: str
    callSign: str
    status: str
    base: str
    distanceKm: Optional[float] = None
    hasGps: bool
    recommended: bool
    lastGpsUpdate: Optional[str] = None


@router.get("/recommend", response_model=List[AmbulanceRecommendationOut])
async def recommend_ambulances(
    incident_lat: float = Query(..., description="Incident latitude"),
    incident_lng: float = Query(..., description="Incident longitude"),
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    """Return available ambulances sorted by distance from incident. Top result is flagged as recommended."""
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=GPS_STALE_MINUTES)

    # Get all available ambulances for this tenant
    amb_result = await db.execute(
        select(Ambulance)
        .where(Ambulance.tenant_id == current_user.tenant_id, Ambulance.status == "available")
        .order_by(Ambulance.call_sign)
    )
    ambulances = amb_result.scalars().all()

    # Get latest GPS fix per ambulance (within stale window)
    gps_result = await db.execute(
        select(GpsTracking)
        .where(GpsTracking.timestamp >= cutoff)
        .order_by(GpsTracking.ambulance_id, GpsTracking.timestamp.desc())
    )
    all_gps = gps_result.scalars().all()
    # Keep only latest per ambulance_id
    latest_gps: dict[str, GpsTracking] = {}
    for g in all_gps:
        if g.ambulance_id not in latest_gps:
            latest_gps[g.ambulance_id] = g

    scored: list[tuple[float, bool, AmbulanceRecommendationOut]] = []
    for amb in ambulances:
        gps = latest_gps.get(amb.id)
        if gps:
            dist = _haversine_km(incident_lat, incident_lng, gps.lat, gps.lng)
            has_gps = True
            last_update = gps.timestamp.isoformat()
        else:
            dist = None
            has_gps = False
            last_update = None
        # Ambulances without GPS sort after those with GPS
        sort_key = dist if dist is not None else 999999
        scored.append((sort_key, has_gps, AmbulanceRecommendationOut(
            id=amb.id,
            callSign=amb.call_sign,
            status=amb.status,
            base=amb.base,
            distanceKm=round(dist, 1) if dist is not None else None,
            hasGps=has_gps,
            recommended=False,
            lastGpsUpdate=last_update,
        )))

    scored.sort(key=lambda x: x[0])

    results = [item[2] for item in scored]
    if results:
        results[0].recommended = True

    return results


@router.get("/locations", response_model=List[AmbulanceLocationOut])
async def get_ambulance_locations(
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    """Real-time GPS positions from B2Field/Navixy. Breadcrumbs persisted to gps_tracking."""
    # Build tracker_id → callsign map from DB so Navixy labels become MARS-XX names
    amb_result = await db.execute(
        select(Ambulance).where(Ambulance.b2field_tracker_id.isnot(None))
    )
    tracker_map: dict[str, str] = {
        amb.b2field_tracker_id: amb.call_sign
        for amb in amb_result.scalars().all()
    }

    raw = await b2field_client.get_tracker_locations(tracker_map=tracker_map)

    # Build tracker_id → Ambulance dict for O(1) breadcrumb lookup
    tracker_to_amb: dict[str, Ambulance] = {}
    all_ambs_result = await db.execute(
        select(Ambulance).where(Ambulance.b2field_tracker_id.isnot(None))
    )
    for amb in all_ambs_result.scalars().all():
        tracker_to_amb[amb.b2field_tracker_id] = amb

    now = datetime.now(timezone.utc)
    for item in raw:
        amb = tracker_to_amb.get(item.get("tracker_id", ""))
        if amb and item.get("lat") and item.get("lng"):
            db.add(GpsTracking(
                ambulance_id=amb.id,
                lat=item["lat"],
                lng=item["lng"],
                speed=item.get("speed"),
                heading=item.get("heading"),
                source="b2field",
                timestamp=now,
            ))
    try:
        await db.commit()
    except Exception:
        await db.rollback()  # Don't let breadcrumb failures break the response

    return [
        AmbulanceLocationOut(
            ambulanceId=item.get("call_sign", item.get("tracker_id", "")),
            callSign=item.get("call_sign", ""),
            lat=item["lat"],
            lng=item["lng"],
            speed=item.get("speed"),
            heading=item.get("heading"),
            lastUpdated=item.get("last_update"),
        )
        for item in raw
    ]


@router.get("", response_model=List[AmbulanceOut])
async def get_ambulances(
    status: Optional[str] = Query(None, description="Filter by status"),
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    query = (
        select(Ambulance)
        .where(Ambulance.tenant_id == current_user.tenant_id)
        .order_by(Ambulance.call_sign)
    )
    if status:
        query = query.where(Ambulance.status == status)
    result = await db.execute(query)
    ambulances = result.scalars().all()
    return [AmbulanceOut.from_orm(a) for a in ambulances]


@router.get("/{ambulance_id}", response_model=AmbulanceOut)
async def get_ambulance(
    ambulance_id: str,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Ambulance).where(Ambulance.id == ambulance_id))
    amb = result.scalar_one_or_none()
    if not amb:
        raise NotFoundError("Ambulance")
    return AmbulanceOut.from_orm(amb)


@router.put("/{ambulance_id}/status", response_model=AmbulanceOut)
async def update_ambulance_status(
    ambulance_id: str,
    body: AmbulanceStatusUpdate,
    current_user=RequireDispatcher,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Ambulance).where(Ambulance.id == ambulance_id))
    amb = result.scalar_one_or_none()
    if not amb:
        raise NotFoundError("Ambulance")

    amb.status = body.status
    await db.commit()
    await db.refresh(amb)
    return AmbulanceOut.from_orm(amb)


@router.put("/{ambulance_id}/crew", response_model=AmbulanceOut)
async def assign_crew(
    ambulance_id: str,
    body: AssignCrewRequest,
    current_user=RequireDispatcher,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Ambulance).where(Ambulance.id == ambulance_id))
    amb = result.scalar_one_or_none()
    if not amb:
        raise NotFoundError("Ambulance")

    amb.crew = body.crew_ids
    await db.commit()
    await db.refresh(amb)
    return AmbulanceOut.from_orm(amb)
