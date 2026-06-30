"""
B2Field / Navixy GPS Integration — Phase 2
Reference: backend/ref/Full-API Documentation 1 (1).pdf

Session key is pre-authenticated and stored in B2FIELD_SESSION_HASH.
All requests pass the hash as a query parameter: ?hash=<token>

Key endpoints:
  - tracker/list          → all tracked devices + last known location
  - track/read            → GPS breadcrumb history for a tracker

Falls back to stub locations if the API call fails or session expires.
"""
import logging
from typing import Optional

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class B2FieldClient:
    """Navixy FSM API client."""

    def __init__(self):
        self.base_url = settings.b2field_api_url

    def _hash(self) -> str:
        return settings.b2field_session_hash

    def _fallback_locations(self) -> list[dict]:
        """Never emit synthetic tracker positions outside development."""
        return self._stub_locations() if settings.is_development else []

    async def get_tracker_locations(
        self,
        tracker_map: Optional[dict[str, str]] = None,
    ) -> list[dict]:
        """
        Return current GPS position for all tracked ambulances.

        tracker_map: optional dict of {navixy_tracker_id → MARS callsign}
            built from the DB (ambulances.b2field_tracker_id → ambulances.call_sign).
            When provided, Navixy labels are replaced with our friendly MARS-XX names.

        Two-step: tracker/list (FSM) for IDs, then tracker/get_states
        (standard Navixy) for real-time GPS coordinates.
        Development may use stub data; production returns no synthetic positions.
        """
        hash_token = self._hash()
        if not hash_token:
            logger.warning("B2Field session hash not configured — no live locations available")
            return self._fallback_locations()

        try:
            async with httpx.AsyncClient(timeout=10) as client:
                # Step 1: get tracker list (metadata + IDs)
                list_resp = await client.get(
                    f"{self.base_url}/tracker/list",
                    params={"hash": hash_token},
                )
                list_resp.raise_for_status()
                list_data = list_resp.json()

            if not list_data.get("success"):
                desc = list_data.get("status", {}).get("description", "unknown error")
                logger.warning(f"B2Field tracker/list failed: {desc}")
                return self._fallback_locations()

            trackers = list_data.get("list", [])
            if not trackers:
                return self._fallback_locations()

            # Build tracker_id → display label:
            # Use DB-supplied tracker_map (MARS-XX names) when available,
            # otherwise fall back to the raw Navixy label (license plate).
            navixy_label_map: dict[str, str] = {str(t["id"]): t.get("label", "") for t in trackers}
            tracker_ids = list(navixy_label_map.keys())

            def _display_name(tid: str) -> str:
                if tracker_map and tid in tracker_map:
                    return tracker_map[tid]
                return navixy_label_map.get(tid, tid)

            # Step 2: get real-time GPS states from standard Navixy endpoint
            import json as _json
            navixy_base = self.base_url.removesuffix("/fsm")
            try:
                async with httpx.AsyncClient(timeout=10) as client:
                    states_resp = await client.get(
                        f"{navixy_base}/tracker/get_states",
                        params={
                            "hash": hash_token,
                            "trackers": _json.dumps([int(i) for i in tracker_ids]),
                            "sensors": "false",
                            "counters": "false",
                            "location": "true",
                            "last_update": "false",
                        },
                    )
                    states_resp.raise_for_status()
                    states_data = states_resp.json()
            except Exception as e:
                logger.warning(f"B2Field get_states failed: {e}")
                states_data = {"success": False}

            if not states_data.get("success"):
                return self._fallback_locations()
            states = states_data.get("states", {})

            result = []
            for tracker_id in tracker_ids:
                state = states.get(tracker_id, {})
                gps = state.get("gps", {})
                loc = gps.get("location", {})
                if not isinstance(loc.get("lat"), (int, float)) or not isinstance(loc.get("lng"), (int, float)):
                    continue
                result.append({
                    "tracker_id": tracker_id,
                    "call_sign": _display_name(tracker_id),
                    "lat": loc.get("lat", 0.0),
                    "lng": loc.get("lng", 0.0),
                    "speed": gps.get("speed"),
                    "heading": gps.get("heading"),
                    "last_update": gps.get("updated"),
                })

            return result

        except Exception as e:
            logger.error(f"B2Field request failed: {e}")
            return self._fallback_locations()

    async def get_tracker_history(
        self,
        tracker_id: str,
        from_ts: str,
        to_ts: str,
    ) -> list[dict]:
        """
        Return GPS breadcrumb history for a tracker.
        from_ts / to_ts are ISO datetime strings.
        """
        hash_token = self._hash()
        if not hash_token:
            return []

        try:
            async with httpx.AsyncClient(timeout=15) as client:
                resp = await client.get(
                    f"{self.base_url}/track/read",
                    params={
                        "hash": hash_token,
                        "tracker_id": tracker_id,
                        "from": from_ts,
                        "to": to_ts,
                        "limit": 1000,
                        "filter": "true",
                    },
                )
                resp.raise_for_status()
                data = resp.json()

            if not data.get("success"):
                return []

            return [
                {
                    "lat": p.get("lat"),
                    "lng": p.get("lng"),
                    "speed": p.get("speed"),
                    "heading": p.get("heading"),
                    "timestamp": p.get("gps_time"),
                }
                for p in data.get("list", [])
            ]

        except Exception as e:
            logger.error(f"B2Field track/read failed for {tracker_id}: {e}")
            return []

    def _stub_locations(self) -> list[dict]:
        """Static Harare positions — used as fallback when API unavailable."""
        return [
            {"tracker_id": "T001", "call_sign": "MARS-01", "lat": -17.8292, "lng": 31.0522, "speed": 0.0, "heading": 0.0, "last_update": None},
            {"tracker_id": "T002", "call_sign": "MARS-02", "lat": -17.8356, "lng": 31.0419, "speed": 45.0, "heading": 90.0, "last_update": None},
            {"tracker_id": "T003", "call_sign": "MARS-03", "lat": -17.8145, "lng": 31.0494, "speed": 0.0, "heading": 0.0, "last_update": None},
            {"tracker_id": "T004", "call_sign": "MARS-04", "lat": -17.8400, "lng": 31.0800, "speed": 0.0, "heading": 0.0, "last_update": None},
        ]


# Singleton instance
b2field_client = B2FieldClient()
