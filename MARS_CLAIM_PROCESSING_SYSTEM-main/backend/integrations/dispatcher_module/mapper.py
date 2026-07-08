"""Map MARS EMS webhook payloads to mars_claims columns."""

from __future__ import annotations

from typing import Any


def _first_patient(payload: dict[str, Any]) -> dict[str, Any]:
    patients = payload.get("data", {}).get("patients") or []
    return patients[0] if patients else {}


def _patient_by_number(payload: dict[str, Any], patient_number: int) -> dict[str, Any]:
    patients = payload.get("data", {}).get("patients") or []
    for patient in patients:
        if patient.get("patientNumber") == patient_number:
            return patient
    return patients[0] if patients else {}


def _location(payload: dict[str, Any]) -> str | None:
    pickup = payload.get("data", {}).get("ticket", {}).get("pickup") or {}
    return pickup.get("address")


def _call_time(payload: dict[str, Any]) -> str | None:
    return payload.get("data", {}).get("ticket", {}).get("callTime")


def _membership(patient: dict[str, Any]) -> str | None:
    payer = patient.get("payer") or {}
    return payer.get("membershipNumber")


def _provider_name(patient: dict[str, Any]) -> str | None:
    payer = patient.get("payer") or {}
    return payer.get("medicalAidProviderName")


def _outcome_status(outcome: str | None) -> str:
    if outcome == "cancelled":
        return "Cancelled"
    if outcome == "completed":
        return "Pending"
    return "Pending"


def _billables(payload: dict[str, Any]) -> tuple[list, list, list]:
    billables = payload.get("data", {}).get("billables") or {}
    procedures = billables.get("interventions") or []
    medications = billables.get("medications") or []
    consumables = billables.get("consumables") or []
    equipment = []
    for item in consumables:
        if isinstance(item, dict):
            label = item.get("name") or item.get("sku") or str(item.get("itemId", ""))
            qty = item.get("quantity")
            equipment.append(f"{label} x{qty}" if qty else label)
        else:
            equipment.append(str(item))
    if isinstance(medications, str):
        medications = [medications]
    return procedures, medications, equipment


def _distance_km(payload: dict[str, Any]) -> float:
    distance = payload.get("data", {}).get("service", {}).get("distance") or {}
    value = distance.get("distanceKm")
    if value is None:
        return 0.0
    try:
        return float(value)
    except (TypeError, ValueError):
        return 0.0


def raised_claim_fields(payload: dict[str, Any], patient_number: int = 1) -> dict[str, Any]:
    patient = _patient_by_number(payload, patient_number)
    ticket_id = payload.get("ticketId")
    return {
        "incident_id": ticket_id,
        "call_sheet_number": ticket_id,
        "patient_number": patient_number,
        "patient_name": patient.get("name"),
        "location": _location(payload),
        "medical_aid_number": _membership(patient),
        "treatment_date": (_call_time(payload) or "")[:32] or None,
        "status": "Pending",
        "caller_info": _provider_name(patient),
    }


def closed_claim_fields(payload: dict[str, Any], patient_number: int = 1) -> dict[str, Any]:
    patient = _patient_by_number(payload, patient_number)
    procedures, medications, equipment = _billables(payload)
    outcome = payload.get("outcome")
    return {
        "patient_name": patient.get("name"),
        "location": _location(payload),
        "medical_aid_number": _membership(patient),
        "procedures": procedures,
        "medications": medications,
        "equipment_used": equipment,
        "distance_km": _distance_km(payload),
        "status": _outcome_status(outcome),
        "caller_info": _provider_name(patient),
    }


def notification_fields(payload: dict[str, Any]) -> dict[str, Any]:
    patient = _first_patient(payload)
    ticket_id = payload.get("ticketId")
    event_type = payload.get("eventType", "ticket.raised")
    return {
        "call_sheet_number": ticket_id,
        "incident_id": ticket_id,
        "patient_name": patient.get("name"),
        "source_module": "Dispatch",
        "status": "new" if event_type == "ticket.raised" else "processed",
    }
