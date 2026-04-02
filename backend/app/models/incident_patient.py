import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class IncidentPatient(Base):
    __tablename__ = "incident_patients"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    incident_id: Mapped[str] = mapped_column(
        String(20), ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    patient_number: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    age: Mapped[int | None] = mapped_column(Integer, nullable=True)
    gender: Mapped[str | None] = mapped_column(String(20), nullable=True)
    consciousness: Mapped[str | None] = mapped_column(String(100), nullable=True)
    condition_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    vitals_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    payment_method: Mapped[str | None] = mapped_column(String(30), nullable=True)
    medical_aid_provider_id: Mapped[str | None] = mapped_column(
        String(20), ForeignKey("medical_aid_providers.id", ondelete="SET NULL"), nullable=True
    )
    medical_aid_membership: Mapped[str | None] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    def __repr__(self) -> str:
        return f"<IncidentPatient incident={self.incident_id} #{self.patient_number}>"
