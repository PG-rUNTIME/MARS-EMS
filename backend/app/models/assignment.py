"""
Assignment model — Phase 2
Links incident → ambulance → crew with full audit trail.
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Assignment(Base):
    __tablename__ = "assignments"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    incident_id: Mapped[str] = mapped_column(
        String(20), ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    ambulance_id: Mapped[str] = mapped_column(
        String(20), ForeignKey("ambulances.id", ondelete="SET NULL"), nullable=True
    )
    crew_ids: Mapped[list[str]] = mapped_column(ARRAY(String), nullable=False, default=list)
    dispatcher_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    assigned_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
