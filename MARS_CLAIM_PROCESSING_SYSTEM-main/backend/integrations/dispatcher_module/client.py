"""Optional outbound HTTP client for MARS EMS dispatcher API."""

from __future__ import annotations

import logging
import os
from typing import Any

import requests

logger = logging.getLogger(__name__)


class MarsEmsClient:
    """Lightweight client for health checks and on-demand claim pulls from MARS EMS."""

    def __init__(
        self,
        base_url: str | None = None,
        timeout: float | None = None,
    ) -> None:
        self.base_url = (base_url or os.environ.get("MARS_EMS_BASE_URL", "http://localhost:8000")).rstrip("/")
        self.api_base = f"{self.base_url}/api/v1"
        self.timeout = timeout or float(os.environ.get("MARS_EMS_TIMEOUT_SECONDS", "15"))

    def health(self) -> dict[str, Any]:
        try:
            response = requests.get(f"{self.base_url}/health", timeout=self.timeout)
            response.raise_for_status()
            return {"ok": True, **response.json()}
        except Exception as exc:
            logger.warning("MARS EMS health check failed: %s", exc)
            return {"ok": False, "error": str(exc)}

    def get_claim(self, claim_id: str, token: str) -> dict[str, Any]:
        response = requests.get(
            f"{self.api_base}/claims/{claim_id}",
            headers={"Authorization": f"Bearer {token}"},
            timeout=self.timeout,
        )
        response.raise_for_status()
        return response.json()

    def list_claims_for_incident(self, incident_id: str, token: str) -> list[dict[str, Any]]:
        response = requests.get(
            f"{self.api_base}/claims",
            params={"incident_id": incident_id},
            headers={"Authorization": f"Bearer {token}"},
            timeout=self.timeout,
        )
        response.raise_for_status()
        return response.json()


mars_ems_client = MarsEmsClient()
