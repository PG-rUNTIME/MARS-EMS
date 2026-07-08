from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import RequireAny, require_roles
from app.core.exceptions import NotFoundError
from app.database import get_db
from app.integrations.health263 import health263_client
from app.models.claim import Claim
from app.models.incident import Incident
from app.models.user import User
from app.schemas.claim import ClaimOut, ClaimStatsOut, CreateClaimRequest, UpdateClaimRequest, UpdateClaimStatusRequest

router = APIRouter()

RequireClaims = Depends(require_roles("claims", "claims_supervisor", "admin", "platform_admin"))
RequireClaimsWrite = Depends(require_roles("claims", "admin", "platform_admin"))


def _now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%H:%M")


def _make_claim_id(seq: int) -> str:
    return f"CLM{seq:03d}"


@router.get("/stats", response_model=ClaimStatsOut)
async def get_claim_stats(
    current_user=RequireClaims,
    db: AsyncSession = Depends(get_db),
):
    one_week_ago = datetime.now(timezone.utc) - timedelta(days=7)

    total_result = await db.execute(
        select(func.count(Claim.id)).where(Claim.tenant_id == current_user.tenant_id)
    )
    total = total_result.scalar() or 0

    week_result = await db.execute(
        select(func.count(Claim.id)).where(
            Claim.tenant_id == current_user.tenant_id,
            Claim.created_at >= one_week_ago,
        )
    )
    this_week = week_result.scalar() or 0

    status_result = await db.execute(
        select(Claim.status, func.count(Claim.id))
        .where(Claim.tenant_id == current_user.tenant_id)
        .group_by(Claim.status)
    )
    by_status = {row[0]: row[1] for row in status_result.all()}

    value_result = await db.execute(
        select(func.coalesce(func.sum(Claim.amount), 0))
        .where(Claim.tenant_id == current_user.tenant_id)
    )
    total_value = float(value_result.scalar() or 0)

    pending_result = await db.execute(
        select(func.coalesce(func.sum(Claim.amount), 0))
        .where(
            Claim.tenant_id == current_user.tenant_id,
            Claim.status.in_(["submitted", "pending"]),
        )
    )
    pending_value = float(pending_result.scalar() or 0)

    return ClaimStatsOut(
        total=total,
        byStatus=by_status,
        totalValue=total_value,
        pendingValue=pending_value,
        thisWeek=this_week,
    )


@router.get("", response_model=List[ClaimOut])
async def list_claims(
    status: Optional[str] = Query(None),
    provider: Optional[str] = Query(None),
    incident_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    current_user=RequireClaims,
    db: AsyncSession = Depends(get_db),
):
    query = (
        select(Claim)
        .where(Claim.tenant_id == current_user.tenant_id)
        .order_by(Claim.created_at.desc())
    )
    if status:
        query = query.where(Claim.status == status)
    if provider:
        query = query.where(Claim.provider == provider)
    if incident_id:
        query = query.where(Claim.incident_id == incident_id)

    query = query.offset((page - 1) * limit).limit(limit)
    result = await db.execute(query)
    claims = result.scalars().all()

    submitter_ids = list({c.submitted_by for c in claims if c.submitted_by})
    names: dict = {}
    if submitter_ids:
        u_res = await db.execute(select(User).where(User.id.in_(submitter_ids)))
        for u in u_res.scalars().all():
            names[u.id] = u.name

    return [ClaimOut.from_orm(c, submitter_name=names.get(c.submitted_by)) for c in claims]


@router.post("", response_model=ClaimOut, status_code=201)
async def create_claim(
    body: CreateClaimRequest,
    current_user=RequireClaimsWrite,
    db: AsyncSession = Depends(get_db),
):
    seq_result = await db.execute(text("SELECT nextval('claim_id_seq')"))
    seq = seq_result.scalar_one()
    claim_id = _make_claim_id(seq)

    # Auto-populate from incident PCR if available
    patient_name = body.patientName
    membership_number = body.membershipNumber
    preauth_code = body.preauthCode

    if body.incidentId:
        inc_result = await db.execute(select(Incident).where(Incident.id == body.incidentId))
        inc = inc_result.scalar_one_or_none()
        if inc:
            if not patient_name:
                patient_name = inc.patient_name
            if not membership_number:
                membership_number = inc.medical_aid_membership
            if not preauth_code:
                preauth_code = inc.preauth_code

    claim = Claim(
        id=claim_id,
        incident_id=body.incidentId,
        patient_number=body.patientNumber,
        patient_name=patient_name,
        provider=body.provider,
        membership_number=membership_number,
        amount=body.amount,
        currency=body.currency,
        status="draft",
        preauth_code=preauth_code,
        notes=body.notes,
        documents=body.documents,
        audit_log=[{"time": _now_iso(), "action": "Claim created", "user": current_user.name}],
        tenant_id=current_user.tenant_id,
    )
    db.add(claim)
    await db.commit()
    await db.refresh(claim)
    return ClaimOut.from_orm(claim, submitter_name=current_user.name)


@router.get("/{claim_id}", response_model=ClaimOut)
async def get_claim(
    claim_id: str,
    current_user=RequireClaims,
    db: AsyncSession = Depends(get_db),
):
    claim = await _get_or_404(claim_id, current_user.tenant_id, db)
    return ClaimOut.from_orm(claim)


@router.patch("/{claim_id}", response_model=ClaimOut)
async def update_claim(
    claim_id: str,
    body: UpdateClaimRequest,
    current_user=RequireClaimsWrite,
    db: AsyncSession = Depends(get_db),
):
    claim = await _get_or_404(claim_id, current_user.tenant_id, db)
    updates = body.model_dump(exclude_unset=True)

    field_map = {
        "patientName": "patient_name",
        "membershipNumber": "membership_number",
        "provider": "provider",
        "amount": "amount",
        "notes": "notes",
        "preauthCode": "preauth_code",
        "documents": "documents",
    }
    changes = []
    for api_field, model_field in field_map.items():
        if api_field in updates:
            old_value = getattr(claim, model_field)
            new_value = updates[api_field]
            if old_value != new_value:
                changes.append(f"{api_field}: {old_value} → {new_value}")
                setattr(claim, model_field, new_value)

    if changes:
        claim.audit_log = (claim.audit_log or []) + [{
            "time": _now_iso(),
            "action": "Claim updated",
            "user": current_user.name,
            "notes": "; ".join(changes),
        }]

    await db.commit()
    await db.refresh(claim)
    return ClaimOut.from_orm(claim)


@router.put("/{claim_id}/status", response_model=ClaimOut)
async def update_claim_status(
    claim_id: str,
    body: UpdateClaimStatusRequest,
    current_user=RequireClaimsWrite,
    db: AsyncSession = Depends(get_db),
):
    valid_statuses = {"draft", "submitted", "pending", "approved", "paid", "disputed", "rejected", "cancelled"}
    if body.status not in valid_statuses:
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail=f"Invalid status: {body.status}")

    claim = await _get_or_404(claim_id, current_user.tenant_id, db)
    old_status = claim.status
    claim.status = body.status

    log_entry = {"time": _now_iso(), "action": f"Status changed: {old_status} → {body.status}", "user": current_user.name}
    if body.notes:
        log_entry["notes"] = body.notes
    claim.audit_log = (claim.audit_log or []) + [log_entry]

    await db.commit()
    await db.refresh(claim)
    return ClaimOut.from_orm(claim)


@router.post("/{claim_id}/submit", response_model=ClaimOut)
async def submit_claim_to_health263(
    claim_id: str,
    current_user=RequireClaimsWrite,
    db: AsyncSession = Depends(get_db),
):
    claim = await _get_or_404(claim_id, current_user.tenant_id, db)

    if claim.provider != "health263":
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Only Health263 claims can be submitted via this endpoint")

    result = await health263_client.submit_claim({
        "membership_number": claim.membership_number,
        "patient_name": claim.patient_name,
        "amount": float(claim.amount) if claim.amount else None,
        "preauth_code": claim.preauth_code,
        "incident_id": claim.incident_id,
        "notes": claim.notes,
        "service_date": claim.created_at.date().isoformat() if claim.created_at else None,
    })

    if result.get("success"):
        claim.external_ref = result.get("externalRef")
        claim.status = "submitted"
        claim.submitted_date = datetime.now(timezone.utc)
        claim.submitted_by = current_user.id
    else:
        claim.status = "submitted"  # Mark as submitted even if Health263 is unreachable
        claim.submitted_date = datetime.now(timezone.utc)
        claim.submitted_by = current_user.id

    log_entry = {
        "time": _now_iso(),
        "action": f"Submitted to Health263{' — ref: ' + claim.external_ref if claim.external_ref else ''}",
        "user": current_user.name,
    }
    claim.audit_log = (claim.audit_log or []) + [log_entry]

    await db.commit()
    await db.refresh(claim)
    return ClaimOut.from_orm(claim, submitter_name=current_user.name)


@router.get("/{claim_id}/status-check")
async def check_claim_status(
    claim_id: str,
    current_user=RequireClaims,
    db: AsyncSession = Depends(get_db),
):
    claim = await _get_or_404(claim_id, current_user.tenant_id, db)

    if not claim.external_ref:
        return {"message": "No external reference — claim not yet submitted to Health263"}

    result = await health263_client.poll_claim_status(claim.external_ref)

    # Sync status back if changed
    status_map = {"approved": "approved", "paid": "paid", "rejected": "rejected", "disputed": "disputed"}
    new_status = status_map.get(result.get("status", "").lower())
    if new_status and new_status != claim.status:
        claim.status = new_status
        claim.audit_log = (claim.audit_log or []) + [{
            "time": _now_iso(),
            "action": f"Status synced from Health263: {new_status}",
            "user": "system",
        }]
        await db.commit()

    return result


async def _get_or_404(claim_id: str, tenant_id: str | None, db: AsyncSession) -> Claim:
    result = await db.execute(
        select(Claim).where(Claim.id == claim_id, Claim.tenant_id == tenant_id)
    )
    claim = result.scalar_one_or_none()
    if not claim:
        raise NotFoundError("Claim")
    return claim
