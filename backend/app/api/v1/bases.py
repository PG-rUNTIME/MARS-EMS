from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import RequireAdmin, RequireAny
from app.core.exceptions import NotFoundError
from app.database import get_db
from app.models.base_location import BaseLocation

router = APIRouter()


class BaseOut(BaseModel):
    id: str
    name: str
    city: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    active: bool = True

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm(cls, b) -> "BaseOut":
        return cls(
            id=b.id,
            name=b.name,
            city=getattr(b, "city", None),
            address=getattr(b, "address", None),
            phone=getattr(b, "phone", None),
            active=getattr(b, "active", True),
        )


class CreateBaseRequest(BaseModel):
    name: str
    city: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None


@router.get("", response_model=List[BaseOut])
async def list_bases(
    active_only: bool = Query(True),
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    query = select(BaseLocation).order_by(BaseLocation.name)
    if active_only:
        query = query.where(BaseLocation.active == True)  # noqa: E712
    result = await db.execute(query)
    return [BaseOut.from_orm(b) for b in result.scalars().all()]


@router.post("", response_model=BaseOut, status_code=201)
async def create_base(
    body: CreateBaseRequest,
    current_user=RequireAdmin,
    db: AsyncSession = Depends(get_db),
):
    count_result = await db.execute(select(BaseLocation))
    next_num = len(count_result.scalars().all()) + 1
    base = BaseLocation(
        id=f"BASE{next_num:03d}",
        name=body.name,
        city=body.city,
        address=body.address,
        phone=body.phone,
        active=True,
        tenant_id=current_user.tenant_id,
    )
    db.add(base)
    await db.commit()
    await db.refresh(base)
    return BaseOut.from_orm(base)


@router.put("/{base_id}", response_model=BaseOut)
async def update_base(
    base_id: str,
    body: CreateBaseRequest,
    current_user=RequireAdmin,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(BaseLocation).where(BaseLocation.id == base_id))
    base = result.scalar_one_or_none()
    if not base:
        raise NotFoundError("Base")
    base.name = body.name
    if body.city is not None:
        base.city = body.city
    if body.address is not None:
        base.address = body.address
    if body.phone is not None:
        base.phone = body.phone
    await db.commit()
    await db.refresh(base)
    return BaseOut.from_orm(base)
