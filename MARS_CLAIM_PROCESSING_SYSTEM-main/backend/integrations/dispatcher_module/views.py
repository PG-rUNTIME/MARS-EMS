"""HTTP views for MARS EMS dispatcher integration."""

import json
import logging
import os

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from api.models import Claim, WebhookEvent
from api.views import require_jwt

from .client import mars_ems_client
from .detail import build_claim_detail, build_ticket_claims
from .service import DispatcherWebhookService
from .signature import SignatureError, verify_mars_signature

logger = logging.getLogger(__name__)
_service = DispatcherWebhookService()


@csrf_exempt
@require_http_methods(["POST"])
def mars_webhook(request):
    """Inbound MARS EMS ticket.raised / ticket.closed webhook."""
    secret = os.environ.get("MARS_WEBHOOK_SECRET", "")
    raw_body = request.body

    try:
        verify_mars_signature(
            raw_body=raw_body,
            timestamp_header=request.headers.get("X-MARS-Timestamp"),
            signature_header=request.headers.get("X-MARS-Signature"),
            secret=secret,
        )
    except SignatureError as exc:
        logger.warning("MARS webhook signature rejected: %s", exc)
        return JsonResponse({"error": str(exc)}, status=401)

    try:
        payload = json.loads(raw_body.decode("utf-8"))
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    try:
        result = _service.process(payload)
    except ValueError as exc:
        return JsonResponse({"error": str(exc)}, status=422)
    except Exception:
        logger.exception("MARS webhook processing failed")
        return JsonResponse({"error": "Processing failed"}, status=500)

    status = 200 if result.get("duplicate") else 201
    return JsonResponse({"success": True, **result}, status=status)


@csrf_exempt
@require_http_methods(["GET"])
def dispatcher_health(request):
    """Check connectivity to MARS EMS dispatcher backend."""
    return JsonResponse({
        "service": "dispatcher-module",
        "marsEms": mars_ems_client.health(),
        "webhookConfigured": bool(os.environ.get("MARS_WEBHOOK_SECRET")),
    })


@csrf_exempt
@require_http_methods(["GET"])
@require_jwt
def dispatcher_claim_detail(request, claim_id: str):
    """Claim row plus latest dispatcher webhook payload for billing review."""
    claim = Claim.objects.filter(pk=claim_id).first()
    if not claim:
        return JsonResponse({"error": "Claim not found"}, status=404)
    return JsonResponse(build_claim_detail(claim))


@csrf_exempt
@require_http_methods(["GET"])
@require_jwt
def dispatcher_ticket_claims(request, ticket_id: str):
    """All claims and webhook events for a dispatcher ticket (incident id)."""
    if not Claim.objects.filter(incident_id=ticket_id).exists() and not WebhookEvent.objects.filter(ticket_id=ticket_id).exists():
        return JsonResponse({"error": "Ticket not found"}, status=404)
    return JsonResponse(build_ticket_claims(ticket_id))


@csrf_exempt
@require_http_methods(["GET"])
@require_jwt
def dispatcher_webhook_events(request):
    """Audit list of processed inbound dispatcher webhook events."""
    ticket_id = request.GET.get("ticketId") or request.GET.get("ticket_id")
    qs = WebhookEvent.objects.all().order_by("-processed_at")
    if ticket_id:
        qs = qs.filter(ticket_id=ticket_id)
    limit = min(int(request.GET.get("limit", "50")), 200)
    events = qs[:limit]
    return JsonResponse([
        {
            "eventId": str(e.event_id),
            "eventType": e.event_type,
            "ticketId": e.ticket_id,
            "tenantId": e.tenant_id,
            "processedAt": e.processed_at.isoformat(),
        }
        for e in events
    ], safe=False)
