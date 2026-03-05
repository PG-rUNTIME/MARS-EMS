"""
Escalation Service

Auto-escalation rules (checked every 60 seconds):
  - CRITICAL incident still 'incoming' after 5 minutes  → SMS dispatcher/supervisor + log
  - HIGH     incident still 'incoming' after 10 minutes → SMS dispatcher/supervisor + log

Manual escalation:
  - POST /api/v1/incidents/{id}/escalate → log + SMS to police or fire brigade

Zimbabwe emergency contacts (configured via .env):
  - Police:    +2632427777777  (0242-777-777)
  - Fire:      +263242783981   (0242-783981)
"""
import asyncio
import logging
from datetime import datetime, timezone, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.config import get_settings
from app.integrations.sms_gateway import sms_gateway
from app.models.escalation import Escalation
from app.models.incident import Incident
from app.models.user import User

logger = logging.getLogger(__name__)
settings = get_settings()


async def _send_escalation_sms(phone: str, incident_id: str, reason: str) -> bool:
    message = (
        f"MARS EMS ESCALATION: Incident {incident_id} requires immediate attention. "
        f"Reason: {reason}. Please respond."
    )
    return await sms_gateway.send(phone, message)


async def _find_supervisor_phones(session: AsyncSession) -> list[str]:
    """Return phone numbers for all active dispatcher/admin users who have phone numbers set."""
    result = await session.execute(
        select(User).where(
            User.role.in_(["dispatcher", "admin"]),
            User.is_active == True,
        )
    )
    phones = []
    for u in result.scalars().all():
        if u.phone_number:
            phones.append(u.phone_number)
    return phones


async def _log_escalation(
    session: AsyncSession,
    incident_id: str,
    escalated_to: str,
    contact: str | None,
    reason: str,
    created_by_id=None,
) -> Escalation:
    esc = Escalation(
        incident_id=incident_id,
        escalated_to=escalated_to,
        contact=contact,
        reason=reason,
        created_by=created_by_id,
    )
    session.add(esc)
    await session.commit()
    await session.refresh(esc)
    return esc


async def escalate_incident(
    session: AsyncSession,
    incident_id: str,
    escalated_to: str,          # 'supervisor' | 'police' | 'fire'
    reason: str,
    created_by_id=None,
) -> Escalation:
    """
    Manually escalate an incident. Sends SMS and logs to escalations table.
    """
    contact_phone: str | None = None

    if escalated_to == "police":
        contact_phone = settings.escalation_police_phone
        await _send_escalation_sms(contact_phone, incident_id, reason)
        logger.info(f"[ESCALATION] {incident_id} → Police ({contact_phone}): {reason}")

    elif escalated_to == "fire":
        contact_phone = settings.escalation_fire_phone
        await _send_escalation_sms(contact_phone, incident_id, reason)
        logger.info(f"[ESCALATION] {incident_id} → Fire Brigade ({contact_phone}): {reason}")

    elif escalated_to == "supervisor":
        # SMS all active dispatcher/admin crew phones
        supervisor_phones = await _find_supervisor_phones(session)
        for phone in supervisor_phones:
            await _send_escalation_sms(phone, incident_id, reason)
        logger.info(f"[ESCALATION] {incident_id} → Supervisor (stub — no user phones in DB yet): {reason}")
        contact_phone = "supervisor"

    return await _log_escalation(
        session=session,
        incident_id=incident_id,
        escalated_to=escalated_to,
        contact=contact_phone,
        reason=reason,
        created_by_id=created_by_id,
    )


async def _run_auto_escalation_check(session_factory: async_sessionmaker):
    """
    Check for incidents that breach response time thresholds and auto-escalate.
    Called by the background loop every 60 seconds.
    """
    now = datetime.now(timezone.utc)

    async with session_factory() as session:
        # Fetch incidents still 'incoming' (not yet dispatched)
        result = await session.execute(
            select(Incident).where(Incident.status == "incoming")
        )
        pending = result.scalars().all()

        for inc in pending:
            age_minutes = (now - inc.call_time.astimezone(timezone.utc)).total_seconds() / 60

            if inc.priority == "critical" and age_minutes >= settings.escalation_critical_delay_minutes:
                threshold = settings.escalation_critical_delay_minutes
            elif inc.priority in ("high", "urgent") and age_minutes >= settings.escalation_high_delay_minutes:
                threshold = settings.escalation_high_delay_minutes
            else:
                continue  # Within acceptable time

            # Check if already escalated recently (within last 30 min) to avoid spam
            esc_result = await session.execute(
                select(Escalation).where(
                    Escalation.incident_id == inc.id,
                    Escalation.escalated_to == "supervisor",
                    Escalation.notified_at >= now - timedelta(minutes=30),
                )
            )
            if esc_result.scalar_one_or_none():
                continue  # Already escalated recently

            reason = (
                f"{inc.priority.upper()} priority incident unattended for "
                f"{int(age_minutes)} minutes (threshold: {threshold} min)"
            )
            logger.warning(f"[AUTO-ESCALATION] {inc.id}: {reason}")
            await escalate_incident(
                session=session,
                incident_id=inc.id,
                escalated_to="supervisor",
                reason=reason,
            )


async def start_escalation_monitor(session_factory: async_sessionmaker):
    """
    Long-running background task. Start this in FastAPI lifespan.
    Checks escalation rules every 60 seconds.
    """
    logger.info("[ESCALATION] Auto-escalation monitor started (60s interval)")
    while True:
        try:
            await _run_auto_escalation_check(session_factory)
        except Exception as e:
            logger.error(f"[ESCALATION] Monitor error: {e}")
        await asyncio.sleep(60)
