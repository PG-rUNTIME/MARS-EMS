"""
Hospitals API
GET /api/v1/hospitals         → list all active hospitals
GET /api/v1/hospitals/{city}  → hospitals by city
"""
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import RequireAny
from app.database import get_db
from app.models.hospital import Hospital

router = APIRouter()


class HospitalOut(BaseModel):
    id: str
    name: str
    city: str
    province: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    emergencyPhone: Optional[str] = None
    type: str
    lat: Optional[float] = None
    lng: Optional[float] = None

    @classmethod
    def from_orm(cls, h) -> "HospitalOut":
        return cls(
            id=h.id,
            name=h.name,
            city=h.city,
            province=h.province,
            address=h.address,
            phone=h.phone,
            emergencyPhone=h.emergency_phone,
            type=h.type,
            lat=h.lat,
            lng=h.lng,
        )


@router.get("", response_model=List[HospitalOut])
async def get_hospitals(
    city: Optional[str] = Query(None, description="Filter by city"),
    province: Optional[str] = Query(None, description="Filter by province (e.g. Harare, Bulawayo, Midlands)"),
    type: Optional[str] = Query(None, description="Filter by type (general|trauma|private|maternity)"),
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    query = select(Hospital).where(Hospital.active == True).order_by(Hospital.province, Hospital.city, Hospital.name)
    if city:
        query = query.where(Hospital.city.ilike(f"%{city}%"))
    if province:
        query = query.where(Hospital.province.ilike(f"%{province}%"))
    if type:
        query = query.where(Hospital.type == type)
    result = await db.execute(query)
    return [HospitalOut.from_orm(h) for h in result.scalars().all()]
