"""
GPS Tracking API — Phase 2
GET /api/v1/ambulances/locations → real-time positions from B2Field proxy

Currently returns stub data from b2field.py.
Replace with live Navixy API calls once credentials are configured.
"""
from typing import List, Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core.dependencies import RequireAny
from app.integrations.b2field import b2field_client

router = APIRouter()


class AmbulanceLocationOut(BaseModel):
    ambulanceId: str  # matches call_sign
    callSign: str
    lat: float
    lng: float
    speed: Optional[float] = None
    heading: Optional[float] = None
    lastUpdated: Optional[str] = None


@router.get("/locations", response_model=List[AmbulanceLocationOut])
async def get_ambulance_locations(current_user=RequireAny):
    """
    Proxies B2Field/Navixy to return real-time GPS positions for all ambulances.
    Returns stub data until B2FIELD_LOGIN/PASSWORD are configured in .env.
    """
    raw = await b2field_client.get_tracker_locations()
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
