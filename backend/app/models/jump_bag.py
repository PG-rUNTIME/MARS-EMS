from datetime import datetime, timezone

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class JumpBag(Base):
    __tablename__ = "jump_bags"

    id: Mapped[str] = mapped_column(String(20), primary_key=True)  # e.g. JB001
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    base: Mapped[str] = mapped_column(String(100), nullable=False, default="Harare Central")
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="ready")  # ready|in_use|maintenance
    tenant_id: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

