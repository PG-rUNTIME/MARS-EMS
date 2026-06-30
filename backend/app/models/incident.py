import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Enum, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

IncidentStatusEnum = Enum(
    "incoming",
    "dispatched",
    "en_route",
    "on_scene",
    "transporting",
    "at_hospital",
    "completed",
    "cancelled",
    name="incident_status",
)

IncidentPriorityEnum = Enum(
    "low",
    "medium",
    "urgent",
    "high",
    "critical",
    name="incident_priority",
)


class Incident(Base):
    __tablename__ = "incidents"

    id: Mapped[str] = mapped_column(String(20), primary_key=True)  # e.g. INC001
    call_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    status: Mapped[str] = mapped_column(IncidentStatusEnum, nullable=False, default="incoming")
    priority: Mapped[str] = mapped_column(IncidentPriorityEnum, nullable=False, default="medium")
    type: Mapped[str] = mapped_column(String(100), nullable=False)

    # Location
    location_lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    location_lng: Mapped[float | None] = mapped_column(Float, nullable=True)
    location_address: Mapped[str] = mapped_column(String(500), nullable=False, default="")

    # Patient info
    patient_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    patient_age: Mapped[int | None] = mapped_column(Integer, nullable=True)
    patient_gender: Mapped[str | None] = mapped_column(String(20), nullable=True)
    patient_membership: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Assignment
    assigned_ambulance_id: Mapped[str | None] = mapped_column(
        String(20), ForeignKey("ambulances.id", ondelete="SET NULL"), nullable=True
    )
    crew: Mapped[list[str]] = mapped_column(ARRAY(String), nullable=False, default=list)

    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    notes: Mapped[str] = mapped_column(Text, nullable=False, default="")

    # Timeline stored as JSONB array: [{time, event, user}]
    timeline: Mapped[list] = mapped_column(JSONB, nullable=False, default=list)

    # Patient Care Report stored as JSONB (full PCR document)
    patient_care_report: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    # Handover record — set when driver completes patient handover at hospital
    handover: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    # Caller info (captured at dispatch, not exposed in incident list)
    caller_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    caller_phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    caller_anonymous: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    caller_phone_unavailable_reason: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Payment
    payment_method: Mapped[str | None] = mapped_column(String(30), nullable=True)  # medical_aid | cash | subscription
    medical_aid_provider_id: Mapped[str | None] = mapped_column(
        String(20), ForeignKey("medical_aid_providers.id", ondelete="SET NULL"), nullable=True
    )
    medical_aid_membership: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Escalation flags (set at call intake)
    police_required: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    fire_required: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    # Pre-authorization (medical aid)
    preauth_required: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    preauth_code: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Multiple Casualty Incident (MCI)
    is_mci: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    mci_estimated_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    mci_triage_categories: Mapped[list[str] | None] = mapped_column(ARRAY(String), nullable=True)

    # Incident category
    incident_category: Mapped[str] = mapped_column(String(20), nullable=False, default="emergency")

    # Transfer-specific fields
    transfer_from_hospital_id: Mapped[str | None] = mapped_column(
        String(20), ForeignKey("hospitals.id", ondelete="SET NULL"), nullable=True
    )
    transfer_to_hospital_id: Mapped[str | None] = mapped_column(
        String(20), ForeignKey("hospitals.id", ondelete="SET NULL"), nullable=True
    )
    transfer_type: Mapped[str | None] = mapped_column(String(30), nullable=True)  # straight | diagnostic | other
    booking_datetime: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    booking_confirmed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    booking_confirmed_by: Mapped[str | None] = mapped_column(String(255), nullable=True)

    tenant_id: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    closure_reason: Mapped[str | None] = mapped_column(String(500), nullable=True)

    def __repr__(self) -> str:
        return f"<Incident {self.id} ({self.status})>"
