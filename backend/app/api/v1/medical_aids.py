from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user, require_roles
from app.database import get_db
from app.models.medical_aid_provider import MedicalAidProvider
from app.models.user import User

router = APIRouter()


class MedicalAidOut(BaseModel):
    id: str
    name: str
    active: bool

    model_config = {"from_attributes": True}


class CreateMedicalAidRequest(BaseModel):
    id: str
    name: str


class UpdateMedicalAidRequest(BaseModel):
    name: Optional[str] = None
    active: Optional[bool] = None


@router.get("/", response_model=list[MedicalAidOut])
async def list_medical_aids(
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    """List all active medical aid providers."""
    result = await db.execute(
        select(MedicalAidProvider)
        .where(MedicalAidProvider.active == True)  # noqa: E712
        .order_by(MedicalAidProvider.name)
    )
    return result.scalars().all()


@router.post("/", response_model=MedicalAidOut)
async def create_medical_aid(
    body: CreateMedicalAidRequest,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(require_roles("admin", "platform_admin")),
):
    """Admin: add a new medical aid provider."""
    existing = await db.get(MedicalAidProvider, body.id)
    if existing:
        raise HTTPException(status_code=409, detail="Provider with this ID already exists")

    provider = MedicalAidProvider(id=body.id, name=body.name, active=True)
    db.add(provider)
    await db.commit()
    await db.refresh(provider)
    return provider


@router.put("/{provider_id}", response_model=MedicalAidOut)
async def update_medical_aid(
    provider_id: str,
    body: UpdateMedicalAidRequest,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(require_roles("admin", "platform_admin")),
):
    """Admin: rename or deactivate a medical aid provider."""
    provider = await db.get(MedicalAidProvider, provider_id)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")

    if body.name is not None:
        provider.name = body.name
    if body.active is not None:
        provider.active = body.active

    await db.commit()
    await db.refresh(provider)
    return provider
