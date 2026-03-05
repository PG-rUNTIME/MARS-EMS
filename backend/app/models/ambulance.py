import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Enum, Float, String
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

AmbulanceStatusEnum = Enum(
    "available",
    "dispatched",
    "on_scene",
    "transporting",
    "out_of_service",
    name="ambulance_status",
)

AmbulanceTypeEnum = Enum(
    "ALS",
    "BLS",
    "Critical Care",
    "Rapid Response",
    name="ambulance_type",
)


class Ambulance(Base):
    __tablename__ = "ambulances"

    id: Mapped[str] = mapped_column(String(20), primary_key=True)  # e.g. AMB001
    call_sign: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)  # MARS-01
    status: Mapped[str] = mapped_column(AmbulanceStatusEnum, nullable=False, default="available")
    type: Mapped[str] = mapped_column(AmbulanceTypeEnum, nullable=False)
    base: Mapped[str] = mapped_column(String(100), nullable=False)

    # GPS location (updated by B2Field proxy in Phase 2)
    location_lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    location_lng: Mapped[float | None] = mapped_column(Float, nullable=True)

    # Crew IDs currently assigned to this ambulance (PostgreSQL array)
    crew: Mapped[list[str]] = mapped_column(ARRAY(String), nullable=False, default=list)

    last_maintenance: Mapped[str | None] = mapped_column(String(20), nullable=True)  # ISO date

    # B2Field tracker ID for GPS integration (Phase 2)
    b2field_tracker_id: Mapped[str | None] = mapped_column(String(50), nullable=True)

    tenant_id: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    def __repr__(self) -> str:
        return f"<Ambulance {self.call_sign} ({self.status})>"
