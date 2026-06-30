from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class InventoryEvent(Base):
    __tablename__ = "inventory_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)  # uuid
    tenant_id: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)

    # procurement|transfer|usage|disposal|adjustment|snapshot
    event_type: Mapped[str] = mapped_column(String(30), nullable=False, index=True)

    item_id: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)

    # source/destination types: warehouse|base|ambulance|jump_bag|procurement
    source_type: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    source_id: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    destination_type: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    destination_id: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)

    batch_id: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    expiry_date: Mapped[str | None] = mapped_column(String(20), nullable=True, index=True)

    incident_id: Mapped[str | None] = mapped_column(String(20), nullable=True, index=True)

    notes: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_by: Mapped[str | None] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True
    )

