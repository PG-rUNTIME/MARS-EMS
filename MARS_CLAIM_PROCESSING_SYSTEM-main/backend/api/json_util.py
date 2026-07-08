import json

from django.utils import timezone
from django.utils.dateparse import parse_datetime

from .models import AuditLog, Claim, MarsUser, Member, Notification, Setting, Tariff


def short_id():
    import random
    import string

    return "".join(random.choices(string.ascii_lowercase + string.digits, k=9))


def _iso(dt):
    if dt is None:
        return None
    if timezone.is_naive(dt):
        dt = timezone.make_aware(dt, timezone.get_current_timezone())
    return dt.isoformat()


def user_to_json(u: MarsUser) -> dict:
    return {
        "id": u.id,
        "email": u.email,
        "displayName": u.display_name,
        "role": u.role,
        "signature": u.signature,
        "avatar": u.avatar,
        "createdAt": _iso(u.created_at),
    }


def claim_to_json(c: Claim) -> dict:
    return {
        "id": c.id,
        "claimNumber": c.claim_number,
        "callSheetNumber": c.call_sheet_number,
        "incidentId": c.incident_id,
        "patientNumber": c.patient_number,
        "location": c.location,
        "callerInfo": c.caller_info,
        "procedures": c.procedures or [],
        "medications": c.medications or [],
        "equipmentUsed": c.equipment_used or [],
        "memberId": c.member_id,
        "medicalAidNumber": c.medical_aid_number,
        "medicalAidSuffix": c.medical_aid_suffix,
        "patientName": c.patient_name,
        "treatmentDate": c.treatment_date,
        "diagnosticCodes": c.diagnostic_codes or [],
        "distanceKm": c.distance_km,
        "totalAmount": c.total_amount,
        "status": c.status,
        "createdAt": _iso(c.created_at),
        "updatedAt": _iso(c.updated_at),
        "claimsOfficerId": c.claims_officer_id,
        "claimsOfficerEmail": c.claims_officer_email,
        "claimsOfficerName": c.claims_officer_name,
        "signature": c.signature,
        "digitalStamp": c.digital_stamp,
        "history": c.history or [],
    }


def member_to_json(m: Member) -> dict:
    return {
        "id": m.id,
        "firstName": m.first_name,
        "lastName": m.last_name,
        "phone": m.phone,
        "medicalAidName": m.medical_aid_name,
        "medicalAidPackage": m.medical_aid_package,
        "medicalAidNumber": m.medical_aid_number,
        "medicalAidSuffix": m.medical_aid_suffix,
        "status": m.status,
    }


def notification_to_json(n: Notification) -> dict:
    return {
        "id": n.id,
        "callSheetNumber": n.call_sheet_number,
        "incidentId": n.incident_id,
        "patientName": n.patient_name,
        "timestamp": _iso(n.timestamp),
        "sourceModule": n.source_module,
        "status": n.status,
    }


def tariff_to_json(t: Tariff) -> dict:
    return {
        "code": t.code,
        "description": t.description,
        "baseRate": t.base_rate,
        "perKmRate": t.per_km_rate,
    }


def audit_to_json(a: AuditLog) -> dict:
    return {
        "id": a.id,
        "action": a.action,
        "timestamp": _iso(a.timestamp),
        "userId": a.user_id,
        "userEmail": a.user_email,
        "userName": a.user_name,
        "details": a.details or {},
    }


def settings_to_dict() -> dict:
    out = {}
    for s in Setting.objects.all():
        try:
            out[s.key] = json.loads(s.value) if s.value else {}
        except json.JSONDecodeError:
            out[s.key] = s.value
    return out


def parse_created_at(val):
    if not val:
        return timezone.now()
    p = parse_datetime(val)
    return p if p else timezone.now()


CLAIM_PATCH_FIELDS = {
    "claimNumber": ("claim_number", str),
    "callSheetNumber": ("call_sheet_number", str),
    "incidentId": ("incident_id", str),
    "patientNumber": ("patient_number", int),
    "location": ("location", str),
    "callerInfo": ("caller_info", str),
    "memberId": ("member_id", str),
    "medicalAidNumber": ("medical_aid_number", str),
    "medicalAidSuffix": ("medical_aid_suffix", str),
    "patientName": ("patient_name", str),
    "treatmentDate": ("treatment_date", str),
    "distanceKm": ("distance_km", float),
    "totalAmount": ("total_amount", float),
    "status": ("status", str),
    "claimsOfficerId": ("claims_officer_id", str),
    "claimsOfficerEmail": ("claims_officer_email", str),
    "claimsOfficerName": ("claims_officer_name", str),
    "signature": ("signature", str),
}

JSON_PATCH_FIELDS = {"procedures", "medications", "equipmentUsed", "diagnosticCodes", "digitalStamp", "history"}

JSON_ATTR_MAP = {
    "procedures": "procedures",
    "medications": "medications",
    "equipmentUsed": "equipment_used",
    "diagnosticCodes": "diagnostic_codes",
    "digitalStamp": "digital_stamp",
    "history": "history",
}
