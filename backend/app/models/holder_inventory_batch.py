from datetime import datetime, timezone

from sqlalchemy import DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class HolderInventoryBatch(Base):
    """
    Batch-level stock held by a holder (base/ambulance/jump_bag), tracked by expiry_date.
    """

    __tablename__ = "holder_inventory_batches"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    tenant_id: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    holder_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)  # base|ambulance|jump_bag
    holder_id: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    item_id: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    expiry_date: Mapped[str] = mapped_column(String(20), nullable=False)  # ISO YYYY-MM-DD
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    last_updated: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

