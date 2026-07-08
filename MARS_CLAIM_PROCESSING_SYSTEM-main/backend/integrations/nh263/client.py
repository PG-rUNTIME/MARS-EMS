"""NH263 / Health263 REST client — config, auth, HTTP, and API calls in one place."""

from __future__ import annotations

import base64
import logging
import os
import threading
from dataclasses import dataclass
from typing import Any, Mapping
from urllib.parse import urljoin

import requests
from django.core.cache import cache

from .exceptions import NH263Error

logger = logging.getLogger(__name__)

CACHE_KEY_TOKEN = "nh263:access_token"
CACHE_KEY_META = "nh263:access_token_meta"
MEMBER_LOOKUP_PATH = "/api/member/lookup"
CLAIM_PROCESS_PATH = "/api/claim/process"


# ---------------------------------------------------------------------------
# Config (NH263_* env vars via python-dotenv in settings)
# ---------------------------------------------------------------------------


def _env(name: str, default: str = "") -> str:
    value = os.environ.get(name)
    if value is None:
        return default
    return value.strip().strip('"').strip("'")


def _env_float(name: str, default: float) -> float:
    raw = _env(name, "")
    if not raw:
        return default
    try:
        return float(raw)
    except ValueError:
        return default


@dataclass(frozen=True)
class NH263Config:
    iam_base_url: str = ""
    api_base_url: str = ""
    client_id: str = ""
    client_secret: str = ""
    basic_auth_token: str = ""
    username: str = ""
    password: str = ""
    scope: str = "openid"
    grant_type: str = "password"
    practice_number: str = ""
    system_identifier: str = ""
    auth_key: str = ""
    fund_code: str = ""
    country_code: str = "ZW"
    timezone: str = "Africa/Harare"
    test_indicator: str = "Y"
    software_identifier: str = ""
    destination_code: str = ""
    vendor_code: str = "MARS"
    nexus_org: str = ""
    http_timeout: float = 30.0
    token_refresh_buffer: float = 60.0

    @property
    def has_client_credentials(self) -> bool:
        return bool(self.client_id and self.client_secret)

    def request_defaults(self) -> dict[str, str]:
        return {
            "practiceNumber": self.practice_number,
            "systemIdentifier": self.system_identifier,
            "authKey": self.auth_key,
            "countryCode": self.country_code,
            "timezone": self.timezone,
            "testIndicator": self.test_indicator,
        }


# ---------------------------------------------------------------------------
# Client
# Config, auth, HTTP, and API calls in one place.
# ---------------------------------------------------------------------------


def load_config() -> NH263Config:
    vendor_code = _env("NH263_VENDOR_CODE", "MARS")
    return NH263Config(
        iam_base_url=_env("NH263_IAM_BASE_URL") or _env("NH263_BASE_URL"),
        api_base_url=_env("NH263_API_BASE_URL"),
        client_id=_env("NH263_CLIENT_ID"),
        client_secret=_env("NH263_CLIENT_SECRET"),
        basic_auth_token=_env("NH263_BASIC_AUTH_TOKEN"),
        username=_env("NH263_USERNAME"),
        password=_env("NH263_PASSWORD"),
        scope=_env("NH263_SCOPE", "openid"),
        grant_type=_env("NH263_GRANT_TYPE", "password"),
        practice_number=_env("NH263_PRACTICE_NUMBER"),
        system_identifier=_env("NH263_SYSTEM_IDENTIFIER"),
        auth_key=_env("NH263_AUTH_KEY"),
        fund_code=_env("NH263_FUND_CODE"),
        country_code=_env("NH263_COUNTRY_CODE", "ZW"),
        timezone=_env("NH263_TIMEZONE", "Africa/Harare"),
        test_indicator=_env("NH263_TEST_INDICATOR", "Y"),
        software_identifier=_env("NH263_SOFTWARE_IDENTIFIER"),
        destination_code=_env("NH263_DESTINATION_CODE"),
        vendor_code=vendor_code,
        nexus_org=_env("NH263_NEXUS_ORG") or vendor_code,
        http_timeout=_env_float("NH263_HTTP_TIMEOUT", 30.0),
        token_refresh_buffer=_env_float("NH263_TOKEN_REFRESH_BUFFER", 60.0),
    )


# ---------------------------------------------------------------------------
# Basic auth header
# ---------------------------------------------------------------------------

3000
def _basic_auth_header(config: NH263Config) -> str:
    if config.basic_auth_token:
        token = config.basic_auth_token.strip()
        if token.lower().startswith("basic "):
            return token
        return f"Basic {token}"
    if config.has_client_credentials:
        raw = f"{config.client_id}:{config.client_secret}".encode("utf-8")
        return "Basic " + base64.b64encode(raw).decode("ascii")
    raise NH263Error(
        "NH263 basic auth not configured: set NH263_BASIC_AUTH_TOKEN "
        "or NH263_CLIENT_ID + NH263_CLIENT_SECRET."
    )


# ---------------------------------------------------------------------------
# Client class
# Entry point for all NH263 API calls.
# ---------------------------------------------------------------------------


class NH263Client:

    def __init__(self, config: NH263Config | None = None) -> None:
        self.config = config or load_config()
        self._session = requests.Session()
        self._token_lock = threading.Lock()

    # --- OAuth token (cached in Django cache) ---

    def get_access_token(self, *, force_refresh: bool = False) -> str:
        return self.get_token(force_refresh=force_refresh)["accessToken"]

    # --- Token ---
    def get_token(self, *, force_refresh: bool = False) -> dict[str, Any]:
        # Check cache first.
        if not force_refresh:
            cached = cache.get(CACHE_KEY_TOKEN)
            if cached:
                meta = cache.get(CACHE_KEY_META) or {}
                return {
                    "accessToken": cached,
                    "tokenType": meta.get("token_type", "Bearer"),
                    "expiresIn": meta.get("expires_in"),
                    "scope": meta.get("scope"),
                    "cached": True,
                }

        # Acquire lock and check cache again.
        with self._token_lock:
            if not force_refresh:
                cached = cache.get(CACHE_KEY_TOKEN)
                if cached:
                    meta = cache.get(CACHE_KEY_META) or {}
                    return {
                        "accessToken": cached,
                        "tokenType": meta.get("token_type", "Bearer"),
                        "expiresIn": meta.get("expires_in"),
                        "scope": meta.get("scope"),
                        "cached": True,
                    }
            # No cached token, or forced refresh, fetch and cache a new one.
            return self._fetch_and_cache_token()

    # --- Token fetch and cache ---
    def _fetch_and_cache_token(self) -> dict[str, Any]:
        cfg = self.config
        if not cfg.iam_base_url:
            raise NH263Error("NH263_IAM_BASE_URL is not configured.")
        if not cfg.username or not cfg.password:
            raise NH263Error(
                "NH263_USERNAME and NH263_PASSWORD are required for the password grant."
            )

        # Build request.
        token_url = cfg.iam_base_url.rstrip("/") + "/oauth2/token"
        headers = {
            "Content-Type": "application/x-www-form-urlencoded",
            "Authorization": _basic_auth_header(cfg),
        }
        form: dict[str, str] = {
            "grant_type": cfg.grant_type,
            "username": cfg.username,
            "password": cfg.password,
        }
        if cfg.scope:
            form["scope"] = cfg.scope

        # Send request.
        logger.info("NH263: requesting access token at %s", token_url)
        try:
            response = self._session.post(
                token_url, headers=headers, data=form, timeout=cfg.http_timeout
            )
        except requests.Timeout as exc:
            raise NH263Error(f"Timeout requesting NH263 access token: {exc}") from exc
        except requests.RequestException as exc:
            raise NH263Error(f"Network error requesting NH263 access token: {exc}") from exc

        if response.status_code != 200:
            preview = response.text[:500] if response.text else ""
            raise NH263Error(
                f"NH263 token endpoint returned {response.status_code}: {preview}"
            )

        try:
            payload: dict[str, Any] = response.json()
        except ValueError as exc:
            raise NH263Error("NH263 token endpoint returned non-JSON body.") from exc

        access_token = payload.get("access_token")
        if not isinstance(access_token, str) or not access_token:
            raise NH263Error("NH263 token endpoint response missing access_token.")

        expires_in = payload.get("expires_in")
        try:
            expires_in_seconds = int(expires_in) if expires_in is not None else 3600
        except (TypeError, ValueError):
            expires_in_seconds = 3600

        ttl = max(int(expires_in_seconds - cfg.token_refresh_buffer), 30)
        cache.set(CACHE_KEY_TOKEN, access_token, ttl)
        meta = {
            "expires_in": expires_in_seconds,
            "token_type": payload.get("token_type", "Bearer"),
            "scope": payload.get("scope"),
        }
        cache.set(CACHE_KEY_META, meta, ttl)
        return {
            "accessToken": access_token,
            "tokenType": meta["token_type"],
            "expiresIn": expires_in_seconds,
            "scope": meta.get("scope"),
            "cached": False,
        }

    # --- HTTP ---

    def _url(self, path: str, *, base: str) -> str:
        if path.startswith(("http://", "https://")):
            return path
        root = (base or "").rstrip("/") + "/"
        return urljoin(root, path.lstrip("/"))

    # --- Request JSON ---
    def _request_json(
        self,
        method: str,
        path: str,
        *,
        base_url: str,
        headers: Mapping[str, str] | None = None,
        json: Any = None,
    ) -> dict[str, Any]:
        url = self._url(path, base=base_url)
        try:
            response = self._session.request(
                method=method.upper(),
                url=url,
                headers=dict(headers or {}),
                json=json,
                timeout=self.config.http_timeout,
            )
        except requests.Timeout as exc:
            raise NH263Error(f"Timeout calling {method} {url}: {exc}") from exc
        except requests.RequestException as exc:
            raise NH263Error(f"Network error calling {method} {url}: {exc}") from exc

        preview = response.text[:500] if response.text else ""
        if response.status_code in (401, 403):
            raise NH263Error(
                f"Upstream rejected credentials ({response.status_code}) "
                f"for {method} {url}: {preview}"
            )
        if response.status_code >= 400:
            raise NH263Error(
                f"Upstream error {response.status_code} for {method} {url}: {preview}"
            )
        if not response.content:
            return {}
        try:
            return response.json()
        except ValueError as exc:
            raise NH263Error(
                f"Upstream returned non-JSON for {method} {url}: {preview}"
            ) from exc

    # --- Create API headers ---
    def _api_headers(self, *, force_refresh: bool = False) -> dict[str, str]:
        cfg = self.config
        org = cfg.nexus_org.strip()
        if not org:
            raise NH263Error(
                "NH263_NEXUS_ORG is not configured (required as X-Nexus-Org on Nexus API calls)."
            )
        return {
            "Accept": "application/json",
            "Authorization": f"Bearer {self.get_access_token(force_refresh=force_refresh)}",
            "X-Nexus-Org": org,
        }

    # --- Automatic Token Refresh   ---
    # Workflow:
    # - Make API call
    # - Receive 401 or 403
    # - Refresh token
    # - Retry once
    def _post_authed(self, path: str, body: Any, *, force_refresh: bool = False) -> dict[str, Any]:
        cfg = self.config
        if not cfg.api_base_url:
            raise NH263Error("NH263_API_BASE_URL is not configured.")

        headers = self._api_headers(force_refresh=force_refresh)
        try:
            return self._request_json(
                "POST", path, base_url=cfg.api_base_url, headers=headers, json=body
            )
        except NH263Error as exc:
            if force_refresh or "rejected credentials" not in str(exc).lower():
                raise
            logger.warning("NH263: token rejected, refreshing and retrying once.")
            headers = self._api_headers(force_refresh=True)
            return self._request_json(
                "POST", path, base_url=cfg.api_base_url, headers=headers, json=body
            )

    # --- API ---

    def lookup_member(
        self,
        member_number: str,
        member_suffix: str = "",
        *,
        fund_code: str | None = None,
        lookup_by: str = "MEMBER_NUMBER",
    ) -> dict[str, Any]:
        cfg = self.config
        defaults = cfg.request_defaults()
        body = {
            "practiceNumber": defaults["practiceNumber"],
            "systemIdentifier": defaults["systemIdentifier"],
            "fundCode": fund_code or cfg.fund_code,
            "authKey": defaults["authKey"],
            "countryCode": defaults["countryCode"],
            "timezone": defaults["timezone"],
            "testIndicator": defaults["testIndicator"],
            "lookupBy": lookup_by,
            "member": {
                "memberNumber": member_number,
                "memberSuffix": member_suffix,
            },
        }
        return self._post_authed(MEMBER_LOOKUP_PATH, body)

    def submit_claim(self, claim_payload: dict[str, Any]) -> dict[str, Any]:
        payload = dict(claim_payload or {})
        payload.setdefault("authToken", self.config.auth_key)
        return self._post_authed(CLAIM_PROCESS_PATH, {"request": payload})

    def process_claim_with_lookup(
        self,
        member_number: str,
        claim: dict[str, Any],
        *,
        member_suffix: str = "",
        fund_code: str | None = None,
    ) -> dict[str, Any]:
        member_response = self.lookup_member(
            member_number, member_suffix, fund_code=fund_code
        )
        merged = merge_member_into_claim(claim, member_response)
        claim_response = self.submit_claim(merged)
        return {
            "member": member_response,
            "claim": claim_response,
            "submittedPayload": merged,
        }


def merge_member_into_claim(
    claim_payload: dict[str, Any],
    member_lookup_raw: dict[str, Any],
) -> dict[str, Any]:
    member_block = (member_lookup_raw or {}).get("member") or {}
    payload = dict(claim_payload or {})

    member_section = dict(payload.get("member") or {})
    if not member_section.get("medicalSchemeNumber"):
        scheme_number = (
            member_block.get("medicalSchemeNumber") or member_block.get("memberNumber")
        )
        if scheme_number:
            member_section["medicalSchemeNumber"] = scheme_number
    if not member_section.get("medicalSchemeName"):
        scheme_name = (
            member_block.get("medicalSchemeName")
            or member_block.get("schemeName")
            or member_block.get("fundName")
        )
        if scheme_name:
            member_section["medicalSchemeName"] = scheme_name
    if member_section:
        payload["member"] = member_section

    patient_section = dict(payload.get("patient") or {})
    personal = dict(patient_section.get("personal") or {})
    field_map = {
        "title": ("title",),
        "surname": ("surname", "lastName"),
        "firstName": ("firstName",),
        "Gender": ("Gender", "gender"),
        "idNumber": ("idNumber", "nationalId"),
        "dateOfBirth": ("dateOfBirth", "dob"),
    }
    for target, sources in field_map.items():
        if personal.get(target):
            continue
        for src in sources:
            value = member_block.get(src)
            if value:
                personal[target] = value
                break
    if personal:
        patient_section["personal"] = personal
    if patient_section:
        payload["patient"] = patient_section

    return payload


__all__ = ["NH263Client", "NH263Config", "load_config", "merge_member_into_claim"]
