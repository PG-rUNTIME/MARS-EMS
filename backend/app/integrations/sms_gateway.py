"""
SMS Gateway — Infobip implementation
Docs: https://www.infobip.com/docs/api/channels/sms/sms-messaging/outbound-sms/send-sms-message

Credentials (set in .env):
    INFOBIP_API_KEY   — API key from https://portal.infobip.com
    INFOBIP_BASE_URL  — Account-specific base URL, e.g. xxxxx.api.infobip.com
    INFOBIP_SENDER    — Sender name shown on recipient's phone (default: MARSEMS)

Falls back to logging stub if credentials are not configured.
"""
import logging

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)


class SmsGateway:
    def __init__(self):
        self.settings = get_settings()

    def _is_configured(self) -> bool:
        return bool(self.settings.infobip_api_key and self.settings.infobip_base_url)

    async def send(self, to: str, message: str) -> bool:
        """
        Send an SMS via Infobip.

        Args:
            to: Phone number — international format, e.g. +263771234567
            message: SMS text (160 chars = single SMS)
        Returns:
            True if accepted by Infobip, False on error.
        """
        if not self._is_configured():
            logger.info(f"[SMS STUB] To: {to} | {message[:80]}")
            return True

        # Infobip expects numbers without leading '+' in some regions,
        # but the API accepts E.164 with '+' too — strip and normalise.
        to_clean = to.replace(" ", "").replace("-", "")

        url = f"https://{self.settings.infobip_base_url}/sms/2/text/advanced"
        headers = {
            "Authorization": f"App {self.settings.infobip_api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        payload = {
            "messages": [
                {
                    "from": self.settings.infobip_sender,
                    "destinations": [{"to": to_clean}],
                    "text": message,
                }
            ]
        }

        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.post(url, headers=headers, json=payload)
                resp.raise_for_status()
                data = resp.json()

            # Infobip returns a messages array; check first message status
            msgs = data.get("messages", [])
            if msgs:
                status = msgs[0].get("status", {})
                group_name = status.get("groupName", "")
                if group_name in ("PENDING", "DELIVERED", "SENT"):
                    logger.info(f"[SMS] Sent to {to_clean} — status: {group_name}")
                    return True
                else:
                    desc = status.get("description", "unknown")
                    logger.warning(f"[SMS] Infobip rejected message to {to_clean}: {desc}")
                    return False

            logger.warning(f"[SMS] Infobip returned empty messages array for {to_clean}")
            return False

        except httpx.HTTPStatusError as e:
            logger.error(f"[SMS] Infobip HTTP error {e.response.status_code} for {to_clean}: {e.response.text}")
            return False
        except Exception as e:
            logger.error(f"[SMS] Failed to send to {to_clean}: {e}")
            return False

    async def notify_crew_dispatch(self, phone: str, incident_id: str, location: str) -> bool:
        message = (
            f"MARS EMS DISPATCH: You are assigned to {incident_id}. "
            f"Location: {location}. Respond immediately."
        )
        return await self.send(phone, message)


sms_gateway = SmsGateway()
