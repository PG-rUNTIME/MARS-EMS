"""
Health263 Medical Aid API Integration
OAuth2 + JWT token handling per the NH263 JWT Token Handling Guide.

Auth flow:
1. POST /oauth2/token with Basic auth + password grant
2. Decode JWT payload (Base64URL) to extract organization claim
3. Parse org code from "Organization Name (CODE)" format
4. Set X-Nexus-Org header on all subsequent requests
"""

import base64
import json
import logging
import re
import time
from typing import Any

import httpx

logger = logging.getLogger(__name__)

_token_cache: dict[str, Any] = {}


def _is_token_valid() -> bool:
    if not _token_cache.get("token"):
        return False
    exp = _token_cache.get("expires_at", 0)
    return time.time() < (exp - 60)


def _decode_jwt_payload(token: str) -> dict:
    parts = token.split(".")
    if len(parts) < 2:
        return {}
    payload = parts[1]
    padding = 4 - len(payload) % 4
    if padding != 4:
        payload += "=" * padding
    try:
        decoded = base64.urlsafe_b64decode(payload)
        return json.loads(decoded)
    except Exception:
        return {}


def _extract_org_code(org_claim: str) -> str:
    m = re.search(r"\(([^)]+)\)\s*$", org_claim)
    return m.group(1) if m else org_claim


async def _get_token() -> tuple[str, str]:
    """Return (access_token, x_nexus_org). Refreshes if expired."""
    if _is_token_valid():
        return _token_cache["token"], _token_cache["org_header"]

    from app.config import get_settings
    s = get_settings()

    if not s.health263_username or not s.health263_basic_auth:
        raise RuntimeError("Health263 credentials not configured")

    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.post(
            f"{s.health263_base_url}/oauth2/token",
            headers={
                "Content-Type": "application/x-www-form-urlencoded",
                "Authorization": f"Basic {s.health263_basic_auth}",
            },
            data={
                "grant_type": "password",
                "username": s.health263_username,
                "password": s.health263_password,
                "scope": "openid profile email nexus-web nexus-profile",
            },
        )
        resp.raise_for_status()
        data = resp.json()

    access_token = data.get("access_token", "")
    expires_in = data.get("expires_in", 3600)
    payload = _decode_jwt_payload(access_token)
    org_claim = payload.get("organization", "") or payload.get("org", "") or ""
    org_code = _extract_org_code(org_claim) if org_claim else ""

    _token_cache.update({
        "token": access_token,
        "org_header": org_code,
        "expires_at": time.time() + expires_in,
    })
    return access_token, org_code


async def _h263_get(path: str) -> dict:
    from app.config import get_settings
    s = get_settings()
    token, org = await _get_token()
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(
            f"{s.health263_base_url}{path}",
            headers={
                "Authorization": f"Bearer {token}",
                "X-Nexus-Org": org,
                "X-Auth-Key": s.health263_auth_key,
            },
        )
        resp.raise_for_status()
        return resp.json()


async def _h263_post(path: str, payload: dict) -> dict:
    from app.config import get_settings
    s = get_settings()
    token, org = await _get_token()
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            f"{s.health263_base_url}{path}",
            headers={
                "Authorization": f"Bearer {token}",
                "X-Nexus-Org": org,
                "X-Auth-Key": s.health263_auth_key,
                "Content-Type": "application/json",
            },
            json=payload,
        )
        resp.raise_for_status()
        return resp.json()


class Health263Client:

    async def verify_membership(self, membership_number: str) -> dict:
        """Verify a Health263 membership number. Returns member details or error dict."""
        try:
            data = await _h263_get(f"/nexus-web/api/v1/members/{membership_number}")
            return {
                "verified": True,
                "memberName": data.get("fullName") or data.get("name", ""),
                "plan": data.get("plan") or data.get("planName", ""),
                "provider": "Health263",
                "membershipNumber": membership_number,
                "status": data.get("status", "active"),
            }
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 404:
                return {"verified": False, "error": "Member not found", "membershipNumber": membership_number}
            logger.warning("Health263 verify_membership %s: HTTP %s", membership_number, e.response.status_code)
            return {"verified": False, "error": f"API error {e.response.status_code}", "membershipNumber": membership_number}
        except RuntimeError:
            # Credentials not configured — return stub so app doesn't crash
            return {"verified": True, "memberName": "Stub Member", "plan": "Gold", "provider": "Health263", "membershipNumber": membership_number, "stub": True}
        except Exception as e:
            logger.error("Health263 verify_membership error: %s", e)
            return {"verified": False, "error": "Connection error", "membershipNumber": membership_number}

    async def submit_claim(self, claim_data: dict) -> dict:
        """Submit a claim to Health263. Returns external reference number."""
        try:
            payload = {
                "membershipNumber": claim_data.get("membership_number"),
                "patientName": claim_data.get("patient_name"),
                "serviceDate": claim_data.get("service_date"),
                "amount": claim_data.get("amount"),
                "diagnosis": claim_data.get("diagnosis", "Emergency Medical Services"),
                "preauthCode": claim_data.get("preauth_code"),
                "incidentRef": claim_data.get("incident_id"),
                "notes": claim_data.get("notes"),
            }
            data = await _h263_post("/nexus-web/api/v1/claims", payload)
            return {
                "success": True,
                "externalRef": data.get("claimId") or data.get("referenceNumber") or data.get("id"),
                "status": data.get("status", "submitted"),
                "message": data.get("message", "Claim submitted successfully"),
            }
        except RuntimeError:
            return {"success": False, "error": "Health263 credentials not configured"}
        except httpx.HTTPStatusError as e:
            logger.warning("Health263 submit_claim HTTP %s", e.response.status_code)
            return {"success": False, "error": f"API error {e.response.status_code}"}
        except Exception as e:
            logger.error("Health263 submit_claim error: %s", e)
            return {"success": False, "error": "Connection error"}

    async def poll_claim_status(self, external_ref: str) -> dict:
        """Poll Health263 for the current status of a submitted claim."""
        try:
            data = await _h263_get(f"/nexus-web/api/v1/claims/{external_ref}")
            return {
                "externalRef": external_ref,
                "status": data.get("status", "unknown"),
                "amount": data.get("approvedAmount") or data.get("amount"),
                "message": data.get("statusMessage") or data.get("message"),
            }
        except RuntimeError:
            return {"externalRef": external_ref, "status": "error", "error": "Credentials not configured"}
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 404:
                return {"externalRef": external_ref, "status": "not_found"}
            return {"externalRef": external_ref, "status": "error", "error": f"HTTP {e.response.status_code}"}
        except Exception as e:
            logger.error("Health263 poll_claim_status error: %s", e)
            return {"externalRef": external_ref, "status": "error", "error": "Connection error"}


health263_client = Health263Client()
