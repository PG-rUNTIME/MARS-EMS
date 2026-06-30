import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import RequireAdmin
from app.core.exceptions import NotFoundError
from app.database import get_db
from app.models.webhook_outbox import WebhookOutbox

router = APIRouter()


def _out(event: WebhookOutbox) -> dict:
    return {
        "eventId": str(event.event_id),
        "eventType": event.event_type,
        "ticketId": event.ticket_id,
        "status": event.status,
        "attemptCount": event.attempt_count,
        "nextAttemptAt": event.next_attempt_at.isoformat(),
        "deliveredAt": event.delivered_at.isoformat() if event.delivered_at else None,
        "responseStatus": event.response_status,
        "lastError": event.last_error,
        "createdAt": event.created_at.isoformat(),
    }


@router.get("/deliveries")
async def list_deliveries(
    ticket_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    current_user=RequireAdmin,
    db: AsyncSession = Depends(get_db),
):
    query = select(WebhookOutbox).where(WebhookOutbox.tenant_id == current_user.tenant_id)
    if ticket_id:
        query = query.where(WebhookOutbox.ticket_id == ticket_id)
    if status:
        query = query.where(WebhookOutbox.status == status)
    result = await db.execute(query.order_by(WebhookOutbox.created_at.desc()).limit(200))
    return [_out(event) for event in result.scalars().all()]


@router.post("/deliveries/{event_id}/replay")
async def replay_delivery(
    event_id: str,
    current_user=RequireAdmin,
    db: AsyncSession = Depends(get_db),
):
    try:
        parsed_event_id = uuid.UUID(event_id)
    except ValueError:
        raise NotFoundError("Webhook event")
    result = await db.execute(
        select(WebhookOutbox).where(
            WebhookOutbox.event_id == parsed_event_id,
            WebhookOutbox.tenant_id == current_user.tenant_id,
        )
    )
    event = result.scalar_one_or_none()
    if not event:
        raise NotFoundError("Webhook event")
    event.status = "pending"
    event.attempt_count = 0
    event.next_attempt_at = datetime.now(timezone.utc)
    event.delivered_at = None
    event.response_status = None
    event.last_error = None
    await db.commit()
    await db.refresh(event)
    return _out(event)
