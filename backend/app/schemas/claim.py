from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel


class AuditEntry(BaseModel):
    time: str
    action: str
    user: str
    notes: Optional[str] = None


class ClaimOut(BaseModel):
    id: str
    incidentId: Optional[str] = None
    patientNumber: int = 1
    patientName: Optional[str] = None
    provider: str
    membershipNumber: Optional[str] = None
    amount: Optional[float] = None
    currency: str = "USD"
    status: str
    submittedDate: Optional[str] = None
    submittedBy: Optional[str] = None
    externalRef: Optional[str] = None
    preauthCode: Optional[str] = None
    notes: Optional[str] = None
    documents: List[str] = []
    auditLog: List[Dict[str, Any]] = []
    tenantId: Optional[str] = None
    createdAt: str
    updatedAt: str

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm(cls, c, submitter_name: Optional[str] = None) -> "ClaimOut":
        return cls(
            id=c.id,
            incidentId=c.incident_id,
            patientNumber=c.patient_number,
            patientName=c.patient_name,
            provider=c.provider,
            membershipNumber=c.membership_number,
            amount=float(c.amount) if c.amount is not None else None,
            currency=c.currency,
            status=c.status,
            submittedDate=c.submitted_date.isoformat() if c.submitted_date else None,
            submittedBy=submitter_name,
            externalRef=c.external_ref,
            preauthCode=c.preauth_code,
            notes=c.notes,
            documents=c.documents or [],
            auditLog=c.audit_log or [],
            tenantId=c.tenant_id,
            createdAt=c.created_at.isoformat(),
            updatedAt=c.updated_at.isoformat(),
        )


class CreateClaimRequest(BaseModel):
    incidentId: Optional[str] = None
    patientNumber: int = 1
    patientName: Optional[str] = None
    provider: str = "health263"
    membershipNumber: Optional[str] = None
    amount: Optional[float] = None
    currency: str = "USD"
    preauthCode: Optional[str] = None
    notes: Optional[str] = None
    documents: List[str] = []


class UpdateClaimStatusRequest(BaseModel):
    status: str
    notes: Optional[str] = None


class UpdateClaimRequest(BaseModel):
    patientName: Optional[str] = None
    membershipNumber: Optional[str] = None
    provider: Optional[str] = None
    amount: Optional[float] = None
    notes: Optional[str] = None
    preauthCode: Optional[str] = None
    documents: Optional[List[str]] = None


class ClaimStatsOut(BaseModel):
    total: int
    byStatus: Dict[str, int]
    totalValue: float
    pendingValue: float
    thisWeek: int
