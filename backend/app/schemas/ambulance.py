from typing import List, Optional

from pydantic import BaseModel


class LocationOut(BaseModel):
    lat: float
    lng: float


class AmbulanceOut(BaseModel):
    """Response shape — matches frontend Ambulance interface exactly."""
    id: str
    callSign: str
    status: str
    type: str
    location: Optional[LocationOut] = None
    crew: List[str] = []
    base: str
    lastMaintenance: Optional[str] = None

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm(cls, amb) -> "AmbulanceOut":
        return cls(
            id=amb.id,
            callSign=amb.call_sign,
            status=amb.status,
            type=amb.type,
            location=LocationOut(lat=amb.location_lat, lng=amb.location_lng)
            if amb.location_lat is not None
            else None,
            crew=amb.crew or [],
            base=amb.base,
            lastMaintenance=amb.last_maintenance,
        )


class AmbulanceStatusUpdate(BaseModel):
    status: str


class AssignCrewRequest(BaseModel):
    crew_ids: List[str]
