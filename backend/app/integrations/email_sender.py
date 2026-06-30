import logging
import smtplib
from email.message import EmailMessage

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


async def send_email(to_emails: list[str], subject: str, body: str) -> bool:
    """
    Sends a plain-text email using SMTP.

    If SMTP isn't configured, we log and return False.
    """
    to_emails = [e.strip() for e in to_emails if e and e.strip()]
    if not to_emails:
        return False

    if not settings.smtp_host:
        logger.warning("[INVENTORY-EMAIL] SMTP not configured; skipping email send.")
        return False

    msg = EmailMessage()
    msg["From"] = settings.smtp_from_email
    msg["To"] = ", ".join(to_emails)
    msg["Subject"] = subject
    msg.set_content(body)

    def _send() -> None:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
            if settings.smtp_starttls:
                smtp.starttls()
            if settings.smtp_username:
                smtp.login(settings.smtp_username, settings.smtp_password)
            smtp.send_message(msg)

    try:
        import asyncio

        await asyncio.to_thread(_send)
        return True
    except Exception:
        logger.exception("[INVENTORY-EMAIL] Failed to send email")
        return False

