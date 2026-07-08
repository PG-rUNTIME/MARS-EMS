"""Verify outbound MARS EMS webhook signatures (HMAC-SHA256)."""

import hashlib
import hmac
import time


class SignatureError(Exception):
    pass


def verify_mars_signature(
    raw_body: bytes,
    timestamp_header: str | None,
    signature_header: str | None,
    secret: str,
    max_age_seconds: int = 300,
) -> None:
    if not secret:
        raise SignatureError("MARS_WEBHOOK_SECRET is not configured")
    if not timestamp_header or not signature_header:
        raise SignatureError("Missing X-MARS-Timestamp or X-MARS-Signature")

    try:
        timestamp = int(timestamp_header)
    except ValueError as exc:
        raise SignatureError("Invalid X-MARS-Timestamp") from exc

    now = int(time.time())
    if abs(now - timestamp) > max_age_seconds:
        raise SignatureError("Timestamp outside replay window")

    expected = hmac.new(
        secret.encode("utf-8"),
        timestamp_header.encode("ascii") + b"." + raw_body,
        hashlib.sha256,
    ).hexdigest()

    provided = signature_header
    if provided.startswith("v1="):
        provided = provided[3:]

    if not hmac.compare_digest(expected, provided):
        raise SignatureError("Invalid signature")
