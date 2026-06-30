import io
import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, Form, HTTPException, Query, UploadFile, File
from fastapi.responses import Response
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import RequireAny, require_roles
from app.core.exceptions import ForbiddenError, NotFoundError
from app.database import get_db
from app.models.document import Document
from app.models.user import User
from app.schemas.document import DocumentOut, DocumentStatsOut, DocumentUpdateRequest

router = APIRouter()

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

# Roles that can read documents
RequireDocReader = Depends(require_roles(
    "platform_admin", "admin", "claims", "claims_supervisor", "dispatcher"
))
# Roles that can upload / update documents
RequireDocWriter = Depends(require_roles(
    "platform_admin", "admin", "claims"
))
# Only platform_admin can delete
RequirePlatformAdmin = Depends(require_roles("platform_admin"))


def _extract_text(file_bytes: bytes, mime_type: str) -> tuple[str | None, str]:
    """OCR/text extraction. PDFs via PyMuPDF; images via Claude vision (fallback: pytesseract)."""
    try:
        if mime_type == "application/pdf":
            import fitz  # PyMuPDF
            doc = fitz.open(stream=file_bytes, filetype="pdf")
            text = "\n".join(page.get_text() for page in doc)
            doc.close()
            return (text.strip() or None, "done")
        elif mime_type.startswith("image/"):
            return _claude_vision_ocr(file_bytes, mime_type)
        else:
            return (None, "skipped")
    except Exception:
        return (None, "failed")


def _claude_vision_ocr(file_bytes: bytes, mime_type: str) -> tuple[str | None, str]:
    """Use Claude haiku vision for image OCR. Falls back to pytesseract if Claude unavailable."""
    import base64
    try:
        from app.config import get_settings
        s = get_settings()
        if s.anthropic_api_key:
            import anthropic
            client = anthropic.Anthropic(api_key=s.anthropic_api_key)
            b64 = base64.standard_b64encode(file_bytes).decode()
            msg = client.messages.create(
                model="claude-haiku-4-5-20251001",
                max_tokens=2000,
                messages=[{
                    "role": "user",
                    "content": [
                        {"type": "image", "source": {"type": "base64", "media_type": mime_type, "data": b64}},
                        {"type": "text", "text": (
                            "Extract all text from this medical document image. "
                            "Return only the extracted text, preserving structure. "
                            "If there is no readable text, return an empty string."
                        )},
                    ],
                }],
            )
            text = msg.content[0].text.strip() if msg.content else ""
            return (text or None, "done")
    except Exception:
        pass  # Fall through to pytesseract

    # Fallback: pytesseract
    try:
        import io as _io
        import pytesseract
        from PIL import Image
        img = Image.open(_io.BytesIO(file_bytes))
        text = pytesseract.image_to_string(img)
        return (text.strip() or None, "done")
    except ImportError:
        return (None, "failed")
    except Exception:
        return (None, "failed")


@router.get("/stats", response_model=DocumentStatsOut)
async def get_document_stats(
    current_user=RequireDocReader,
    db: AsyncSession = Depends(get_db),
):
    one_week_ago = datetime.now(timezone.utc) - timedelta(days=7)

    base_q = select(Document).where(Document.tenant_id == current_user.tenant_id)

    total_result = await db.execute(
        select(func.count(Document.id)).where(Document.tenant_id == current_user.tenant_id)
    )
    total = total_result.scalar() or 0

    archived_result = await db.execute(
        select(func.count(Document.id)).where(
            Document.tenant_id == current_user.tenant_id,
            Document.status == "archived",
        )
    )
    archived = archived_result.scalar() or 0

    week_result = await db.execute(
        select(func.count(Document.id)).where(
            Document.tenant_id == current_user.tenant_id,
            Document.created_at >= one_week_ago,
        )
    )
    this_week = week_result.scalar() or 0

    type_result = await db.execute(
        select(Document.document_type, func.count(Document.id))
        .where(Document.tenant_id == current_user.tenant_id)
        .group_by(Document.document_type)
    )
    by_type = {row[0]: row[1] for row in type_result.all()}

    return DocumentStatsOut(
        total=total,
        byType=by_type,
        uploadedThisWeek=this_week,
        archived=archived,
    )


@router.get("", response_model=List[DocumentOut])
async def list_documents(
    doc_type: Optional[str] = Query(None, alias="type"),
    incident_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None, description="active | archived"),
    search: Optional[str] = Query(None, description="Search title or OCR text"),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    current_user=RequireDocReader,
    db: AsyncSession = Depends(get_db),
):
    query = (
        select(Document)
        .where(Document.tenant_id == current_user.tenant_id)
        .order_by(Document.created_at.desc())
    )
    if doc_type:
        query = query.where(Document.document_type == doc_type)
    if incident_id:
        query = query.where(Document.incident_id == incident_id)
    if status:
        query = query.where(Document.status == status)
    if search:
        from sqlalchemy import or_
        pattern = f"%{search}%"
        query = query.where(
            or_(Document.title.ilike(pattern), Document.ocr_text.ilike(pattern))
        )

    offset = (page - 1) * limit
    query = query.offset(offset).limit(limit)

    result = await db.execute(query)
    docs = result.scalars().all()

    # Resolve uploader names in one query
    uploader_ids = list({d.uploaded_by for d in docs if d.uploaded_by})
    names: dict[uuid.UUID, str] = {}
    if uploader_ids:
        u_result = await db.execute(select(User).where(User.id.in_(uploader_ids)))
        for u in u_result.scalars().all():
            names[u.id] = u.name

    return [DocumentOut.from_orm(d, uploader_name=names.get(d.uploaded_by)) for d in docs]


@router.post("/upload", response_model=DocumentOut, status_code=201)
async def upload_document(
    file: UploadFile = File(...),
    title: str = Form(...),
    documentType: str = Form("other"),
    incidentId: Optional[str] = Form(None),
    patientName: Optional[str] = Form(None),
    tags: Optional[str] = Form(None),   # comma-separated
    notes: Optional[str] = Form(None),
    current_user=RequireDocWriter,
    db: AsyncSession = Depends(get_db),
):
    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File exceeds 10 MB limit")

    mime_type = file.content_type or "application/octet-stream"
    ocr_text, ocr_status = _extract_text(file_bytes, mime_type)

    tag_list = [t.strip() for t in tags.split(",") if t.strip()] if tags else []

    doc = Document(
        title=title,
        document_type=documentType,
        file_content=file_bytes,
        file_name=file.filename or "upload",
        mime_type=mime_type,
        file_size=len(file_bytes),
        incident_id=incidentId or None,
        patient_name=patientName or None,
        tags=tag_list,
        notes=notes or None,
        status="active",
        ocr_text=ocr_text,
        ocr_status=ocr_status,
        uploaded_by=current_user.id,
        tenant_id=current_user.tenant_id,
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)
    return DocumentOut.from_orm(doc, uploader_name=current_user.name)


@router.get("/{doc_id}", response_model=DocumentOut)
async def get_document(
    doc_id: str,
    current_user=RequireDocReader,
    db: AsyncSession = Depends(get_db),
):
    doc = await _get_doc_or_404(doc_id, current_user.tenant_id, db)
    return DocumentOut.from_orm(doc)


@router.get("/{doc_id}/download")
async def download_document(
    doc_id: str,
    current_user=RequireDocReader,
    db: AsyncSession = Depends(get_db),
):
    doc = await _get_doc_or_404(doc_id, current_user.tenant_id, db)
    return Response(
        content=doc.file_content,
        media_type=doc.mime_type,
        headers={"Content-Disposition": f'attachment; filename="{doc.file_name}"'},
    )


@router.put("/{doc_id}", response_model=DocumentOut)
async def update_document(
    doc_id: str,
    body: DocumentUpdateRequest,
    current_user=RequireDocWriter,
    db: AsyncSession = Depends(get_db),
):
    doc = await _get_doc_or_404(doc_id, current_user.tenant_id, db)

    if body.title is not None:
        doc.title = body.title
    if body.tags is not None:
        doc.tags = body.tags
    if body.notes is not None:
        doc.notes = body.notes
    if body.status is not None:
        if body.status not in ("active", "archived"):
            raise HTTPException(status_code=422, detail="status must be 'active' or 'archived'")
        doc.status = body.status

    await db.commit()
    await db.refresh(doc)
    return DocumentOut.from_orm(doc)


@router.delete("/{doc_id}", status_code=204)
async def delete_document(
    doc_id: str,
    current_user=RequirePlatformAdmin,
    db: AsyncSession = Depends(get_db),
):
    doc = await _get_doc_or_404(doc_id, current_user.tenant_id, db)
    await db.delete(doc)
    await db.commit()


async def _get_doc_or_404(doc_id: str, tenant_id: str | None, db: AsyncSession) -> Document:
    try:
        uid = uuid.UUID(doc_id)
    except ValueError:
        raise NotFoundError("Document")
    result = await db.execute(
        select(Document).where(Document.id == uid, Document.tenant_id == tenant_id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise NotFoundError("Document")
    return doc
