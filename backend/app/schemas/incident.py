from datetime import datetime
from typing import Any, Dict, List, Literal, Optional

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
    # Payment
    paymentMethod: Optional[str] = None
    medicalAidProvider: Optional[str] = None   # resolved name, not ID
    medicalAidMembership: Optional[str] = None
    # Caller flags
    callerAnonymous: bool = False
    # Escalation flags
    policeRequired: bool = False
    fireRequired: bool = False
    # Pre-authorization
    preauthRequired: bool = False
    preauthCode: Optional[str] = None
    # Multiple Casualty Incident
    isMci: bool = False
    mciEstimatedCount: Optional[int] = None
    mciTriageCategories: Optional[List[str]] = None
    # Category (emergency | transfer)
    incidentCategory: str = "emergency"
    # Transfer fields (resolved names, not IDs)
    transferFromHospital: Optional[str] = None
    transferToHospital: Optional[str] = None
    transferType: Optional[str] = None
    bookingDatetime: Optional[str] = None
    bookingConfirmed: bool = False
    bookingConfirmedBy: Optional[str] = None
    closedAt: Optional[str] = None
    closureReason: Optional[str] = None

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm(
        cls,
        inc,
        ambulance_callsign: Optional[str] = None,
        crew_names: Optional[List[str]] = None,
        medical_aid_name: Optional[str] = None,
    ) -> "IncidentOut":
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
            paymentMethod=getattr(inc, "payment_method", None),
            medicalAidProvider=medical_aid_name,
            medicalAidMembership=getattr(inc, "medical_aid_membership", None),
            callerAnonymous=getattr(inc, "caller_anonymous", False) or False,
            policeRequired=getattr(inc, "police_required", False) or False,
            fireRequired=getattr(inc, "fire_required", False) or False,
            preauthRequired=getattr(inc, "preauth_required", False) or False,
            preauthCode=getattr(inc, "preauth_code", None),
            isMci=getattr(inc, "is_mci", False) or False,
            mciEstimatedCount=getattr(inc, "mci_estimated_count", None),
            mciTriageCategories=getattr(inc, "mci_triage_categories", None),
            incidentCategory=getattr(inc, "incident_category", None) or "emergency",
            transferType=getattr(inc, "transfer_type", None),
            bookingDatetime=(
                inc.booking_datetime.isoformat()
                if getattr(inc, "booking_datetime", None)
                else None
            ),
            bookingConfirmed=getattr(inc, "booking_confirmed", False) or False,
            bookingConfirmedBy=getattr(inc, "booking_confirmed_by", None),
            closedAt=(inc.closed_at.isoformat() if getattr(inc, "closed_at", None) else None),
            closureReason=getattr(inc, "closure_reason", None),
        )


class CreateIncidentRequest(BaseModel):
    type: str
    priority: str = "medium"
    location: LocationIn
    patientInfo: PatientInfoIn = PatientInfoIn()
    description: str
    notes: str = ""
    caller: Optional[Dict[str, str]] = None  # {name, phone}
    callerAnonymous: bool = False
    callerPhoneUnavailableReason: Optional[str] = None
    paymentMethod: Optional[Literal["medical_aid", "cash"]] = None
    medicalAidProviderId: Optional[str] = None
    medicalAidMembership: Optional[str] = None
    policeRequired: bool = False
    fireRequired: bool = False
    preauthRequired: bool = False
    preauthCode: Optional[str] = None
    isMci: bool = False
    mciEstimatedCount: Optional[int] = None
    mciTriageCategories: Optional[List[str]] = None
    # Full intake list. Entry 1 remains denormalized in patientInfo for compatibility;
    # entries 2+ are persisted as incident_patients.
    patients: Optional[List[Dict[str, Any]]] = None


class UpdateStatusRequest(BaseModel):
    status: str
    user: str  # display name of person making the change
    reason: Optional[str] = None


class HandoverRequest(BaseModel):
    facility: str
    receivingClinician: str
    clinicianRole: Optional[str] = None
    handoverTime: str  # HH:MM
    patientConditionOnHandover: str = "stable"
    handoverNotes: Optional[str] = None
    driverName: Optional[str] = None


class CreateTransferRequest(CreateIncidentRequest):
    """Transfer-specific incident creation — extends base with transfer fields."""
    transferFromHospitalId: Optional[str] = None
    transferToHospitalId: Optional[str] = None
    transferType: Optional[str] = None       # straight | diagnostic | other
    bookingDatetime: Optional[str] = None    # ISO datetime string
    bookingConfirmed: bool = False
    bookingConfirmedBy: Optional[str] = None


class PatientRecordIn(BaseModel):
    patientNumber: int = 1
    name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    consciousness: Optional[str] = None
    conditionSummary: Optional[str] = None
    vitalsNotes: Optional[str] = None
    paymentMethod: Optional[Literal["medical_aid", "cash"]] = None
    medicalAidProviderId: Optional[str] = None
    medicalAidMembership: Optional[str] = None


class PatientRecordOut(BaseModel):
    id: str
    incidentId: str
    patientNumber: int
    name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    consciousness: Optional[str] = None
    conditionSummary: Optional[str] = None
    vitalsNotes: Optional[str] = None
    paymentMethod: Optional[str] = None
    medicalAidMembership: Optional[str] = None

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm(cls, p) -> "PatientRecordOut":
        return cls(
            id=str(p.id),
            incidentId=p.incident_id,
            patientNumber=p.patient_number,
            name=p.name,
            age=p.age,
            gender=p.gender,
            consciousness=p.consciousness,
            conditionSummary=p.condition_summary,
            vitalsNotes=p.vitals_notes,
            paymentMethod=p.payment_method,
            medicalAidMembership=p.medical_aid_membership,
        )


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
