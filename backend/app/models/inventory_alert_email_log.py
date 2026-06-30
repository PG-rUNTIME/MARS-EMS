from datetime import datetime, timezone, date

from sqlalchemy import Date, DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class InventoryAlertEmailLog(Base):
    """
    Tracks that we've already sent the daily inventory alert email for a given
    tenant and date, to avoid duplicate emails when multiple workers run.
    """

    __tablename__ = "inventory_alert_email_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tenant_id: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    sent_for_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)

    recipient_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

