"""
GPS Tracking model — Phase 2
Breadcrumb trail from B2Field/Navixy proxy.
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class GpsTracking(Base):
    __tablename__ = "gps_tracking"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    ambulance_id: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    lat: Mapped[float] = mapped_column(Float, nullable=False)
    lng: Mapped[float] = mapped_column(Float, nullable=False)
    speed: Mapped[float | None] = mapped_column(Float, nullable=True)  # km/h
    heading: Mapped[float | None] = mapped_column(Float, nullable=True)  # degrees
    source: Mapped[str] = mapped_column(String(50), nullable=False, default="b2field")
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True
    )
