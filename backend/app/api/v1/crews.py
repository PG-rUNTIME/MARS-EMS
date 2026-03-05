"""
Crews API — Phase 2
GET  /api/v1/crews              → list all crew
GET  /api/v1/crews/available    → on_duty crew only
GET  /api/v1/crews/{id}         → single crew member
POST /api/v1/crews              → add crew member
PUT  /api/v1/crews/{id}/status  → update status
PUT  /api/v1/crews/{id}/ambulance → assign/unassign ambulance
"""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import RequireAny, RequireAdmin, RequireDispatcher
from app.core.exceptions import NotFoundError
from app.database import get_db
from app.models.crew import Crew

router = APIRouter()


class CrewOut(BaseModel):
    id: str
    name: str
    role: str
    qualification: Optional[str] = None
    status: str
    phone: Optional[str] = None
    email: Optional[str] = None
    base: Optional[str] = None
    assignedAmbulance: Optional[str] = None

    @classmethod
    def from_orm(cls, c) -> "CrewOut":
        return cls(
            id=c.id,
            name=c.name,
            role=c.role,
            qualification=c.qualification,
            status=c.status,
            phone=c.phone,
            email=c.email,
            base=c.base,
            assignedAmbulance=c.assigned_ambulance_id,
        )


class CrewStatusUpdate(BaseModel):
    status: str


class CrewAmbulanceAssign(BaseModel):
    ambulance_id: Optional[str] = None  # None = unassign


class CrewCreate(BaseModel):
    name: str
    role: str
    qualification: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    base: Optional[str] = None


@router.post("", response_model=CrewOut, status_code=201)
async def create_crew_member(
    body: CrewCreate,
    current_user=RequireAdmin,
    db: AsyncSession = Depends(get_db),
):
    if not current_user.tenant_id:
        raise HTTPException(status_code=400, detail="User has no tenant_id — cannot create crew")

    from sqlalchemy import text as _text
    seq_result = await db.execute(_text("SELECT nextval('crew_id_seq')"))
    seq = seq_result.scalar_one()
    crew = Crew(
        id=f"U{seq:06d}",
        name=body.name,
        role=body.role,
        qualification=body.qualification,
        phone=body.phone,
        email=body.email,
        base=body.base,
        status="on_duty",
        tenant_id=current_user.tenant_id,
    )
    db.add(crew)
    await db.commit()
    await db.refresh(crew)
    return CrewOut.from_orm(crew)


@router.get("", response_model=List[CrewOut])
async def get_crew(current_user=RequireAny, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Crew)
        .where(Crew.tenant_id == current_user.tenant_id)
        .order_by(Crew.name)
    )
    return [CrewOut.from_orm(c) for c in result.scalars().all()]


@router.get("/available", response_model=List[CrewOut])
async def get_available_crew(current_user=RequireAny, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Crew)
        .where(Crew.tenant_id == current_user.tenant_id)
        .where(Crew.status == "on_duty")
        .order_by(Crew.name)
    )
    return [CrewOut.from_orm(c) for c in result.scalars().all()]


@router.get("/{crew_id}", response_model=CrewOut)
async def get_crew_member(crew_id: str, current_user=RequireAny, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Crew).where(Crew.id == crew_id))
    c = result.scalar_one_or_none()
    if not c:
        raise NotFoundError("Crew member")
    return CrewOut.from_orm(c)


@router.put("/{crew_id}/status", response_model=CrewOut)
async def update_crew_status(
    crew_id: str,
    body: CrewStatusUpdate,
    current_user=RequireDispatcher,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Crew).where(Crew.id == crew_id))
    c = result.scalar_one_or_none()
    if not c:
        raise NotFoundError("Crew member")
    c.status = body.status
    await db.commit()
    await db.refresh(c)
    return CrewOut.from_orm(c)


@router.put("/{crew_id}/ambulance", response_model=CrewOut)
async def assign_crew_ambulance(
    crew_id: str,
    body: CrewAmbulanceAssign,
    current_user=RequireDispatcher,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Crew).where(Crew.id == crew_id))
    c = result.scalar_one_or_none()
    if not c:
        raise NotFoundError("Crew member")
    c.assigned_ambulance_id = body.ambulance_id
    await db.commit()
    await db.refresh(c)
    return CrewOut.from_orm(c)
