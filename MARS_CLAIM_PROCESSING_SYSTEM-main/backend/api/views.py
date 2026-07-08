import json
import logging
import random
from functools import wraps

import bcrypt
import jwt
from django.conf import settings
from django.http import HttpResponse, JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from integrations.nh263 import NH263Client
from integrations.nh263.exceptions import NH263Error

_nh263 = NH263Client()

from .json_util import (
    CLAIM_PATCH_FIELDS,
    JSON_ATTR_MAP,
    JSON_PATCH_FIELDS,
    audit_to_json,
    claim_to_json,
    member_to_json,
    notification_to_json,
    parse_created_at,
    settings_to_dict,
    short_id,
    tariff_to_json,
    user_to_json,
)
from .models import AuditLog, Claim, MarsUser, Member, Notification, Setting, Tariff

logger = logging.getLogger(__name__)


def _json(request):
    if not request.body:
        return {}
    return json.loads(request.body)


def require_jwt(view):
    @wraps(view)
    def _wrapped(request, *args, **kwargs):
        auth = request.META.get("HTTP_AUTHORIZATION", "")
        if not auth.startswith("Bearer "):
            return JsonResponse({"error": "Unauthorized"}, status=401)
        token = auth.split(" ", 1)[1].strip()
        try:
            payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
        except jwt.PyJWTError:
            return JsonResponse({"error": "Forbidden"}, status=403)
        user = MarsUser.objects.filter(id=payload.get("id")).first()
        if not user:
            return JsonResponse({"error": "Forbidden"}, status=403)
        request.mars_user = user
        return view(request, *args, **kwargs)

    return _wrapped


def admin_only(view):
    @wraps(view)
    def _wrapped(request, *args, **kwargs):
        if request.mars_user.role != "admin":
            return JsonResponse({"error": "Admin only"}, status=403)
        return view(request, *args, **kwargs)

    return _wrapped


@csrf_exempt
@require_http_methods(["GET", "HEAD"])
def api_root(request):
    return JsonResponse(
        {
            "service": "MARS Claims API (Django)",
            "ui": "http://localhost:5173/",
            "auth": "POST /api/auth/login",
            "docs": "/docs",
        }
    )


@require_http_methods(["GET", "HEAD"])
def api_docs(request):
    """Simple HTML list of routes; most JSON endpoints need Authorization: Bearer <jwt>."""
    rows = [
        ("GET", "/api/", "Service meta (JSON)"),
        ("POST", "/api/auth/login", "Login JSON: email, password → token"),
        ("GET, POST", "/api/users", "List users (GET) or create (POST); JWT"),
        ("PATCH", "/api/users/profile", "Update profile; JWT"),
        ("DELETE", "/api/users/&lt;id&gt;", "Delete user; admin JWT"),
        ("GET, POST", "/api/claims", "List or create claims; JWT"),
        ("PATCH", "/api/claims/&lt;id&gt;", "Update claim; JWT"),
        ("GET", "/api/notifications", "List notifications; JWT"),
        ("PATCH", "/api/notifications/&lt;id&gt;", "Mark read; JWT"),
        ("POST", "/api/notifications/simulate", "Dev helper; JWT"),
        ("GET", "/api/members", "List members; JWT"),
        ("GET", "/api/members/verify", "Verify member; JWT"),
        ("GET", "/api/settings", "Settings; JWT"),
        ("PATCH", "/api/settings/&lt;key&gt;", "Update setting; admin JWT"),
        ("GET, POST", "/api/tariffs", "List or upsert tariffs; JWT"),
        ("GET, DELETE", "/api/tariffs/&lt;code&gt;", "Get or delete tariff; JWT"),
        ("GET, POST", "/api/audit-logs", "List or append audit; JWT"),
        ("GET", "/api/nh263/token", "NH263 OAuth access token; JWT (?refresh=true)"),
        ("POST", "/api/nh263/members/lookup", "NH263 member lookup; JWT"),
        ("POST", "/api/nh263/claims/process", "NH263 claim submit; JWT"),
        ("POST", "/api/nh263/claims/process-with-lookup", "NH263 lookup-then-submit; JWT"),
        ("POST", "/api/webhooks/mars", "MARS EMS dispatcher webhook (HMAC signed)"),
        ("GET", "/api/integrations/dispatcher/health", "Dispatcher integration health"),
        ("GET", "/api/integrations/dispatcher/claims/&lt;id&gt;", "Claim + dispatcher payload; JWT"),
        ("GET", "/api/integrations/dispatcher/tickets/&lt;ticketId&gt;", "Ticket claims + events; JWT"),
        ("GET", "/api/integrations/dispatcher/events", "Webhook audit log; JWT"),
        ("*", "/admin/", "Django admin (staff user)"),
    ]
    body = "".join(
        f"<tr><td><code>{m}</code></td><td><code>{p}</code></td><td>{d}</td></tr>"
        for m, p, d in rows
    )
    html = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>MARS API — routes</title>
<style>
body{{font-family:system-ui,sans-serif;max-width:56rem;margin:2rem auto;padding:0 1rem;line-height:1.5}}
table{{border-collapse:collapse;width:100%}}
th,td{{border:1px solid #ccc;padding:0.5rem;text-align:left;vertical-align:top}}
th{{background:#0a1d37;color:#fff}}
code{{font-size:0.9em;word-break:break-all}}
</style></head>
<body>
<h1>MARS Claims API</h1>
<p>JSON API on this host. Use the app UI at <a href="http://localhost:5173/">http://localhost:5173/</a>
(Vite proxies <code>/api</code> here). Most routes require <code>Authorization: Bearer &lt;jwt&gt;</code>.</p>
<table><thead><tr><th>Methods</th><th>Path</th><th>Notes</th></tr></thead><tbody>{body}</tbody></table>
</body></html>"""
    return HttpResponse(html)


@csrf_exempt
@require_http_methods(["POST"])
def auth_login(request):
    try:
        data = _json(request)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    email = (data.get("email") or "").strip()
    password = data.get("password") or ""
    user = MarsUser.objects.filter(email=email).first()
    if not user:
        return JsonResponse({"error": "Invalid email or password"}, status=401)
    try:
        ok = bcrypt.checkpw(password.encode("utf-8"), user.password.encode("utf-8"))
    except ValueError:
        ok = False
    if not ok:
        return JsonResponse({"error": "Invalid email or password"}, status=401)
    token = jwt.encode(
        {"id": user.id, "email": user.email, "role": user.role},
        settings.JWT_SECRET,
        algorithm="HS256",
    )
    if isinstance(token, bytes):
        token = token.decode("utf-8")
    return JsonResponse({"token": token, "user": user_to_json(user)})


@csrf_exempt
@require_http_methods(["GET", "POST"])
@require_jwt
def users_collection(request):
    if request.method == "GET":
        return _users_list(request)
    return users_create(request)


def _users_list(request):
    users = MarsUser.objects.all().values("id", "email", "display_name", "role", "created_at")
    out = []
    for u in users:
        out.append(
            {
                "id": u["id"],
                "email": u["email"],
                "displayName": u["display_name"],
                "role": u["role"],
                "createdAt": u["created_at"].isoformat() if u["created_at"] else None,
            }
        )
    return JsonResponse(out, safe=False)


def users_create(request):
    try:
        data = _json(request)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    email = data.get("email")
    password = data.get("password")
    display_name = data.get("displayName", "")
    role = data.get("role", "officer")
    if not email or not password:
        return JsonResponse({"error": "email and password required"}, status=400)
    if MarsUser.objects.filter(email=email).exists():
        return JsonResponse({"error": "User already exists"}, status=400)
    if request.mars_user.role != "admin":
        return JsonResponse({"error": "Admin only"}, status=403)
    uid = short_id()
    hashed = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=10)).decode("utf-8")
    MarsUser.objects.create(
        id=uid,
        email=email,
        password=hashed,
        display_name=display_name,
        role=role,
        created_at=timezone.now(),
    )
    return JsonResponse({"id": uid, "email": email, "displayName": display_name, "role": role})


@csrf_exempt
@require_http_methods(["DELETE"])
@require_jwt
@admin_only
def users_delete(request, user_id):
    MarsUser.objects.filter(id=user_id).delete()
    return JsonResponse({"success": True})


@csrf_exempt
@require_http_methods(["PATCH"])
@require_jwt
def users_profile(request):
    try:
        data = _json(request)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    u = request.mars_user
    display_name = data.get("displayName", u.display_name)
    password = data.get("password")
    signature = data.get("signature")
    avatar = data.get("avatar")
    u.display_name = display_name
    if password:
        u.password = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=10)).decode("utf-8")
    if signature is not None:
        u.signature = signature
    if avatar is not None:
        u.avatar = avatar
    u.save()
    return JsonResponse(user_to_json(u))


@csrf_exempt
@require_http_methods(["GET", "POST"])
@require_jwt
def claims_collection(request):
    if request.method == "GET":
        qs = Claim.objects.order_by("-created_at")
        incident_id = request.GET.get("incidentId") or request.GET.get("incident_id")
        patient_number = request.GET.get("patientNumber") or request.GET.get("patient_number")
        if incident_id:
            qs = qs.filter(incident_id=incident_id)
        if patient_number:
            qs = qs.filter(patient_number=int(patient_number))
        return JsonResponse([claim_to_json(c) for c in qs], safe=False)
    return _claims_create(request)


def _claims_create(request):
    try:
        data = _json(request)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    now = timezone.now()
    cid = data.get("id") or short_id()
    Claim.objects.create(
        id=cid,
        claim_number=data.get("claimNumber"),
        call_sheet_number=data.get("callSheetNumber"),
        incident_id=data.get("incidentId"),
        patient_number=int(data.get("patientNumber") or 1),
        location=data.get("location"),
        caller_info=data.get("callerInfo"),
        procedures=data.get("procedures") or [],
        medications=data.get("medications") or [],
        equipment_used=data.get("equipmentUsed") or [],
        member_id=data.get("memberId"),
        medical_aid_number=data.get("medicalAidNumber"),
        medical_aid_suffix=data.get("medicalAidSuffix"),
        patient_name=data.get("patientName"),
        treatment_date=data.get("treatmentDate"),
        diagnostic_codes=data.get("diagnosticCodes") or [],
        distance_km=data.get("distanceKm") or 0,
        total_amount=data.get("totalAmount") or 0,
        status=data.get("status") or "Pending",
        created_at=parse_created_at(data.get("createdAt")),
        updated_at=now,
        claims_officer_id=data.get("claimsOfficerId"),
        claims_officer_email=data.get("claimsOfficerEmail"),
        claims_officer_name=data.get("claimsOfficerName"),
        signature=data.get("signature"),
        digital_stamp=data.get("digitalStamp"),
        history=data.get("history") or [],
    )
    c = Claim.objects.get(pk=cid)
    return JsonResponse({"id": cid, **claim_to_json(c)})


@csrf_exempt
@require_http_methods(["GET", "PATCH"])
@require_jwt
def claims_detail(request, claim_id):
    c = Claim.objects.filter(pk=claim_id).first()
    if not c:
        return JsonResponse({"error": "Not found"}, status=404)
    if request.method == "GET":
        return JsonResponse(claim_to_json(c))
    return _claims_patch_body(request, c)


def _claims_patch_body(request, c: Claim):
    try:
        data = _json(request)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    for k, v in data.items():
        if k in CLAIM_PATCH_FIELDS:
            attr, caster = CLAIM_PATCH_FIELDS[k]
            if v is None:
                setattr(c, attr, None)
            elif caster is float:
                setattr(c, attr, float(v))
            elif caster is int:
                setattr(c, attr, int(v))
            else:
                setattr(c, attr, str(v) if not isinstance(v, str) else v)
        elif k in JSON_PATCH_FIELDS:
            setattr(c, JSON_ATTR_MAP[k], v if isinstance(v, (list, dict)) else json.loads(v) if isinstance(v, str) else v)
    c.updated_at = timezone.now()
    c.save()
    return JsonResponse({"success": True})


@csrf_exempt
@require_http_methods(["GET"])
@require_jwt
def notifications_list(request):
    items = Notification.objects.order_by("-timestamp")[:20]
    return JsonResponse([notification_to_json(n) for n in items], safe=False)


@csrf_exempt
@require_http_methods(["PATCH"])
@require_jwt
def notifications_patch(request, notif_id):
    try:
        data = _json(request)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    Notification.objects.filter(pk=notif_id).update(status=data.get("status", "read"))
    return JsonResponse({"success": True})


@csrf_exempt
@require_http_methods(["POST"])
@require_jwt
def notifications_simulate(request):
    call_sheets = [
        {"cs": "CS-1021", "inc": "INC-2024-101", "patient": "Alice Johnson", "module": "Dispatch"},
        {"cs": "CS-1022", "inc": "INC-2024-102", "patient": "Bob Wilson", "module": "Ambulance"},
        {"cs": "CS-1023", "inc": "INC-2024-103", "patient": "Charlie Davis", "module": "Inventory"},
        {"cs": "CS-1024", "inc": "INC-2024-104", "patient": "Diana Prince", "module": "Dispatch"},
    ]
    r = random.choice(call_sheets)
    nid = short_id()
    Notification.objects.create(
        id=nid,
        call_sheet_number=r["cs"],
        incident_id=r["inc"],
        patient_name=r["patient"],
        source_module=r["module"],
        status="new",
        timestamp=timezone.now(),
    )
    return JsonResponse({"id": nid, **r})


@csrf_exempt
@require_http_methods(["GET"])
@require_jwt
def members_list(request):
    members = Member.objects.order_by("last_name", "first_name")
    return JsonResponse([member_to_json(m) for m in members], safe=False)


@csrf_exempt
@require_http_methods(["GET"])
@require_jwt
def members_verify(request):
    return JsonResponse(
        {
            "active": True,
            "member": {"id": "m1", "firstName": "Verified", "lastName": "Member", "status": "Active"},
        }
    )


@csrf_exempt
@require_http_methods(["GET"])
@require_jwt
def settings_get(request):
    return JsonResponse(settings_to_dict())


@csrf_exempt
@require_http_methods(["PATCH"])
@require_jwt
@admin_only
def settings_patch(request, key):
    try:
        data = _json(request)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    value = data.get("value")
    Setting.objects.update_or_create(key=key, defaults={"value": json.dumps(value)})
    return JsonResponse({"success": True})


@csrf_exempt
@require_http_methods(["GET", "POST"])
@require_jwt
def tariffs_collection(request):
    if request.method == "GET":
        return JsonResponse([tariff_to_json(t) for t in Tariff.objects.all()], safe=False)
    return _tariffs_upsert(request)


def _tariffs_upsert(request):
    if request.mars_user.role != "admin":
        return JsonResponse({"error": "Admin only"}, status=403)
    try:
        data = _json(request)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    Tariff.objects.update_or_create(
        code=data.get("code"),
        defaults={
            "description": data.get("description", ""),
            "base_rate": float(data.get("baseRate", 0)),
            "per_km_rate": float(data.get("perKmRate", 0)),
        },
    )
    return JsonResponse({"success": True})


@csrf_exempt
@require_http_methods(["GET", "DELETE"])
@require_jwt
def tariffs_by_code(request, code):
    if request.method == "GET":
        t = Tariff.objects.filter(code__iexact=code).first()
        if not t:
            return JsonResponse({"error": "Tariff not found"}, status=404)
        return JsonResponse(tariff_to_json(t))
    if request.mars_user.role != "admin":
        return JsonResponse({"error": "Admin only"}, status=403)
    Tariff.objects.filter(code=code).delete()
    return JsonResponse({"success": True})


@csrf_exempt
@require_http_methods(["GET", "POST"])
@require_jwt
def audit_collection(request):
    if request.method == "GET":
        if request.mars_user.role != "admin":
            return JsonResponse({"error": "Admin only"}, status=403)
        logs = AuditLog.objects.order_by("-timestamp")[:100]
        return JsonResponse([audit_to_json(a) for a in logs], safe=False)
    return _audit_create(request)


def _audit_create(request):
    try:
        data = _json(request)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    u = request.mars_user
    aid = short_id()
    AuditLog.objects.create(
        id=aid,
        action=data.get("action", ""),
        timestamp=timezone.now(),
        user_id=u.id,
        user_email=u.email,
        user_name=u.display_name or u.email,
        details=data.get("details") or {},
    )
    return JsonResponse({"success": True})


# ---------------------------------------------------------------------------
# NH263 / Health263 integration endpoints
# ---------------------------------------------------------------------------


def _nh263_error_response(exc: Exception):
    """Map an NH263/integration exception onto a JSON error response."""
    logger.warning("NH263 call failed: %s", exc)
    return JsonResponse({"error": "NH263 upstream error", "detail": str(exc)}, status=502)


def _nh263_force_refresh(request) -> bool:
    if request.GET.get("refresh", "").lower() in ("1", "true", "yes"):
        return True
    if request.method == "POST" and request.body:
        try:
            data = _json(request)
        except json.JSONDecodeError:
            return False
        return bool(data.get("refresh"))
    return False


@csrf_exempt
@require_http_methods(["GET", "POST"])
@require_jwt
def nh263_token(request):
    """Return the NH263 OAuth access token (from cache or IAM).

    Query ``?refresh=true`` or POST ``{"refresh": true}`` to force a new token.
    """
    try:
        result = _nh263.get_token(force_refresh=_nh263_force_refresh(request))
    except NH263Error as exc:
        return _nh263_error_response(exc)
    return JsonResponse(result)


@csrf_exempt
@require_http_methods(["POST"])
@require_jwt
def nh263_member_lookup(request):
    """Look up a member via the NH263 switch.

    Request JSON:
        {
            "memberNumber": "...",          // required
            "memberSuffix": "01",           // optional, defaults to ""
            "fundCode": "ABC",              // optional, falls back to NH263_FUND_CODE
            "lookupBy": "MEMBER_NUMBER"     // optional
        }
    """
    try:
        data = _json(request)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    member_number = (data.get("memberNumber") or "").strip()
    if not member_number:
        return JsonResponse({"error": "memberNumber is required"}, status=400)
    member_suffix = (data.get("memberSuffix") or "").strip()
    fund_code = data.get("fundCode") or None
    lookup_by = data.get("lookupBy") or "MEMBER_NUMBER"

    try:
        raw = _nh263.lookup_member(
            member_number,
            member_suffix,
            fund_code=fund_code,
            lookup_by=lookup_by,
        )
    except NH263Error as exc:
        return _nh263_error_response(exc)
    return JsonResponse(raw, safe=False)


@csrf_exempt
@require_http_methods(["POST"])
@require_jwt
def nh263_claim_process(request):
    """Submit a claim payload directly to NH263 ``/api/claim/process``.

    Request JSON: the NH263 ``request`` body (transaction, provider, member,
    patient, claimHeader, service[], ...). The integration layer wraps it in
    the required ``{"request": ...}`` envelope before sending.
    """
    try:
        data = _json(request)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    if not isinstance(data, dict) or not data:
        return JsonResponse({"error": "claim payload must be a non-empty JSON object"}, status=400)

    try:
        raw = _nh263.submit_claim(data)
    except NH263Error as exc:
        return _nh263_error_response(exc)
    return JsonResponse(raw, safe=False)


@csrf_exempt
@require_http_methods(["POST"])
@require_jwt
def nh263_claim_process_with_lookup(request):
    """Look up the member first, merge results into a claim, then submit.

    Request JSON:
        {
            "memberNumber": "...",       // required
            "memberSuffix": "01",        // optional
            "fundCode": "ABC",           // optional
            "claim": { ... NH263 claim payload ... }  // required
        }

    Response JSON:
        {
            "member": <member lookup raw>,
            "claim":  <claim process raw>,
            "submittedPayload": <merged claim payload that was actually sent>
        }
    """
    try:
        data = _json(request)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    member_number = (data.get("memberNumber") or "").strip()
    if not member_number:
        return JsonResponse({"error": "memberNumber is required"}, status=400)
    claim_payload = data.get("claim")
    if not isinstance(claim_payload, dict) or not claim_payload:
        return JsonResponse(
            {"error": "claim must be a non-empty JSON object"}, status=400
        )

    member_suffix = (data.get("memberSuffix") or "").strip()
    fund_code = data.get("fundCode") or None

    try:
        result = _nh263.process_claim_with_lookup(
            member_number,
            claim_payload,
            member_suffix=member_suffix,
            fund_code=fund_code,
        )
    except NH263Error as exc:
        return _nh263_error_response(exc)
    return JsonResponse(result, safe=False)
