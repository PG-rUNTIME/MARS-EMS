from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class DocumentOut(BaseModel):
    id: str
    title: str
    documentType: str
    fileName: str
    mimeType: str
    fileSize: int
    incidentId: Optional[str] = None
    patientName: Optional[str] = None
    tags: List[str] = []
    notes: Optional[str] = None
    status: str
    ocrText: Optional[str] = None
    ocrStatus: str
    uploadedBy: Optional[str] = None
    tenantId: Optional[str] = None
    createdAt: str
    updatedAt: str

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm(cls, doc, uploader_name: Optional[str] = None) -> "DocumentOut":
        return cls(
            id=str(doc.id),
            title=doc.title,
            documentType=doc.document_type,
            fileName=doc.file_name,
            mimeType=doc.mime_type,
            fileSize=doc.file_size,
            incidentId=doc.incident_id,
            patientName=doc.patient_name,
            tags=doc.tags or [],
            notes=doc.notes,
            status=doc.status,
            ocrText=doc.ocr_text,
            ocrStatus=doc.ocr_status,
            uploadedBy=uploader_name,
            tenantId=doc.tenant_id,
            createdAt=doc.created_at.isoformat() if hasattr(doc.created_at, "isoformat") else str(doc.created_at),
            updatedAt=doc.updated_at.isoformat() if hasattr(doc.updated_at, "isoformat") else str(doc.updated_at),
        )


class DocumentUpdateRequest(BaseModel):
    title: Optional[str] = None
    tags: Optional[List[str]] = None
    notes: Optional[str] = None
    status: Optional[str] = None  # active | archived


class DocumentStatsOut(BaseModel):
    total: int
    byType: dict
    uploadedThisWeek: int
    archived: int
