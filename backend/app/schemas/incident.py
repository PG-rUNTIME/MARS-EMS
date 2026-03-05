from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel


class LocationIn(BaseModel):
    lat: Optional[float] = None
    lng: Optional[float] = None
    address: str


class PatientInfoIn(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    membership: Optional[str] = None


class TimelineEntry(BaseModel):
    time: str
    event: str
    user: str


class IncidentOut(BaseModel):
    """Response shape — matches frontend Incident interface exactly."""
    id: str
    callTime: str
    status: str
    priority: str
    type: str
    location: LocationIn
    patientInfo: PatientInfoIn
    assignedAmbulance: Optional[str] = None
    crew: List[str] = []
    description: str
    notes: str
    timeline: List[TimelineEntry] = []
    patientCareReport: Optional[Dict[str, Any]] = None
    handover: Optional[Dict[str, Any]] = None

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm(cls, inc, ambulance_callsign: Optional[str] = None, crew_names: Optional[List[str]] = None) -> "IncidentOut":
        # Prefer the resolved callsign when provided (set by dispatch endpoint).
        # Fall back to the raw DB id only when no callsign is known.
        display_ambulance = ambulance_callsign or inc.assigned_ambulance_id
        return cls(
            id=inc.id,
            callTime=inc.call_time.isoformat() if hasattr(inc.call_time, "isoformat") else str(inc.call_time),
            status=inc.status,
            priority=inc.priority,
            type=inc.type,
            location=LocationIn(
                lat=inc.location_lat,
                lng=inc.location_lng,
                address=inc.location_address,
            ),
            patientInfo=PatientInfoIn(
                name=inc.patient_name,
                age=inc.patient_age,
                gender=inc.patient_gender,
                membership=inc.patient_membership,
            ),
            assignedAmbulance=display_ambulance,
            crew=crew_names if crew_names is not None else (inc.crew or []),
            description=inc.description,
            notes=inc.notes,
            timeline=[TimelineEntry(**t) for t in (inc.timeline or [])],
            patientCareReport=inc.patient_care_report,
            handover=inc.handover,
        )


class CreateIncidentRequest(BaseModel):
    type: str
    priority: str = "medium"
    location: LocationIn
    patientInfo: PatientInfoIn = PatientInfoIn()
    description: str
    notes: str = ""
    caller: Optional[Dict[str, str]] = None  # {name, phone}


class UpdateStatusRequest(BaseModel):
    status: str
    user: str  # display name of person making the change


class HandoverRequest(BaseModel):
    facility: str
    receivingClinician: str
    clinicianRole: Optional[str] = None
    handoverTime: str  # HH:MM
    patientConditionOnHandover: str = "stable"
    handoverNotes: Optional[str] = None
    driverName: Optional[str] = None


class AttachPCRRequest(BaseModel):
    """Patient Care Report — stored as JSONB, no schema enforcement."""
    patientName: Optional[str] = None
    chiefComplaint: Optional[str] = None
    presentingCondition: Optional[str] = None
    vitals: Optional[Dict[str, Any]] = None
    patientHistory: Optional[Dict[str, Any]] = None
    physicalExam: Optional[str] = None
    treatmentProvided: Optional[List[str]] = None
    medicationsAdministered: Optional[List[Dict[str, Any]]] = None
    patientDisposition: Optional[str] = None
    responseTime: Optional[str] = None
    arrivalTime: Optional[str] = None
    departureTime: Optional[str] = None
    hospitalArrivalTime: Optional[str] = None

    model_config = {"extra": "allow"}  # allow any additional PCR fields
