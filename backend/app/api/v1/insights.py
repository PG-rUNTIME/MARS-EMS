"""
AI Insights API — per-module analytics powered by Claude claude-sonnet-4-6.
Metrics are computed from the DB; Claude writes the narrative summary.
Results are cached in Redis for 30 minutes.
"""

import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import require_roles
from app.database import get_db

logger = logging.getLogger(__name__)
router = APIRouter()

CACHE_TTL = 1800  # 30 minutes

RequireInsights = Depends(require_roles(
    "platform_admin", "admin", "claims_supervisor", "dispatcher", "inventory_supervisor"
))


class InsightOut(BaseModel):
    module: str
    metrics: dict
    narrative: Optional[str] = None
    cached: bool = False
    generatedAt: str


async def _get_redis():
    try:
        import redis.asyncio as aioredis
        from app.config import get_settings
        s = get_settings()
        return await aioredis.from_url(s.redis_url, decode_responses=True)
    except Exception:
        return None


async def _get_cached(key: str) -> Optional[dict]:
    r = await _get_redis()
    if not r:
        return None
    try:
        raw = await r.get(key)
        if raw:
            return json.loads(raw)
    except Exception:
        pass
    return None


async def _set_cached(key: str, data: dict) -> None:
    r = await _get_redis()
    if not r:
        return
    try:
        await r.setex(key, CACHE_TTL, json.dumps(data))
    except Exception:
        pass


def _call_claude(module: str, metrics: dict) -> Optional[str]:
    """Call Claude claude-sonnet-4-6 synchronously for narrative. Returns None on any error."""
    try:
        from app.config import get_settings
        s = get_settings()
        if not s.anthropic_api_key:
            return None

        import anthropic
        client = anthropic.Anthropic(api_key=s.anthropic_api_key)

        prompt = f"""You are an AI analyst for MARS EMS, an emergency medical services platform in Zimbabwe.
Analyze these {module} metrics and provide a brief, actionable summary.

Metrics:
{json.dumps(metrics, indent=2)}

Respond with exactly 3 sections, each on a new line starting with the label:
KEY INSIGHTS: [2-3 bullet points with the most important observations, citing specific numbers]
ALERT: [The single most urgent risk or issue right now, or "None" if all looks healthy]
RECOMMENDATION: [One specific, actionable recommendation for management]

Be concise. Use numbers. Be specific to EMS operations in Zimbabwe."""

        msg = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=400,
            messages=[{"role": "user", "content": prompt}],
        )
        return msg.content[0].text if msg.content else None
    except Exception as e:
        logger.warning("Claude insights call failed: %s", e)
        return None


async def _dispatch_metrics(db: AsyncSession, tenant_id: str) -> dict:
    from app.models.incident import Incident
    now = datetime.now(timezone.utc)
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)

    today_r = await db.execute(
        select(func.count(Incident.id)).where(
            Incident.tenant_id == tenant_id, Incident.call_time >= today
        )
    )
    week_r = await db.execute(
        select(func.count(Incident.id)).where(
            Incident.tenant_id == tenant_id, Incident.call_time >= week_ago
        )
    )
    active_r = await db.execute(
        select(func.count(Incident.id)).where(
            Incident.tenant_id == tenant_id,
            Incident.status.in_(["incoming", "dispatched", "en_route", "on_scene", "transporting"]),
        )
    )
    status_r = await db.execute(
        select(Incident.status, func.count(Incident.id))
        .where(Incident.tenant_id == tenant_id, Incident.call_time >= month_ago)
        .group_by(Incident.status)
    )
    priority_r = await db.execute(
        select(Incident.priority, func.count(Incident.id))
        .where(Incident.tenant_id == tenant_id, Incident.call_time >= month_ago)
        .group_by(Incident.priority)
    )
    mci_r = await db.execute(
        select(func.count(Incident.id)).where(
            Incident.tenant_id == tenant_id,
            Incident.is_mci == True,
            Incident.call_time >= month_ago,
        )
    )

    return {
        "incidentsToday": today_r.scalar() or 0,
        "incidentsThisWeek": week_r.scalar() or 0,
        "activeIncidents": active_r.scalar() or 0,
        "byStatus_30d": {r[0]: r[1] for r in status_r.all()},
        "byPriority_30d": {r[0]: r[1] for r in priority_r.all()},
        "mciIncidents_30d": mci_r.scalar() or 0,
        "periodDays": 30,
    }


async def _claims_metrics(db: AsyncSession, tenant_id: str) -> dict:
    try:
        from app.models.claim import Claim
        now = datetime.now(timezone.utc)
        week_ago = now - timedelta(days=7)
        month_ago = now - timedelta(days=30)

        total_r = await db.execute(
            select(func.count(Claim.id)).where(Claim.tenant_id == tenant_id)
        )
        status_r = await db.execute(
            select(Claim.status, func.count(Claim.id))
            .where(Claim.tenant_id == tenant_id)
            .group_by(Claim.status)
        )
        value_r = await db.execute(
            select(func.coalesce(func.sum(Claim.amount), 0))
            .where(Claim.tenant_id == tenant_id, Claim.status.in_(["approved", "paid"]))
        )
        week_r = await db.execute(
            select(func.count(Claim.id)).where(
                Claim.tenant_id == tenant_id, Claim.created_at >= week_ago
            )
        )
        provider_r = await db.execute(
            select(Claim.provider, func.count(Claim.id))
            .where(Claim.tenant_id == tenant_id, Claim.created_at >= month_ago)
            .group_by(Claim.provider)
        )
        return {
            "totalClaims": total_r.scalar() or 0,
            "byStatus": {r[0]: r[1] for r in status_r.all()},
            "approvedPaidValue": float(value_r.scalar() or 0),
            "newThisWeek": week_r.scalar() or 0,
            "byProvider_30d": {r[0]: r[1] for r in provider_r.all()},
        }
    except Exception:
        return {"error": "Claims data unavailable"}


async def _inventory_metrics(db: AsyncSession, tenant_id: str) -> dict:
    try:
        from app.models.inventory_item import InventoryItem
        from app.models.inventory_batch import InventoryBatch
        from sqlalchemy import and_
        now = datetime.now(timezone.utc)
        thirty_days = (now + timedelta(days=30)).date()

        total_r = await db.execute(
            select(func.count(InventoryItem.id)).where(InventoryItem.tenant_id == tenant_id)
        )
        expiring_r = await db.execute(
            select(func.count(InventoryBatch.id)).where(
                InventoryBatch.tenant_id == tenant_id,
                InventoryBatch.expiry_date <= thirty_days,
                InventoryBatch.quantity > 0,
            )
        )
        return {
            "totalItems": total_r.scalar() or 0,
            "expiringSoon30d": expiring_r.scalar() or 0,
        }
    except Exception:
        return {"error": "Inventory data unavailable"}


@router.get("/dispatch", response_model=InsightOut)
async def dispatch_insights(
    force_refresh: bool = Query(False),
    current_user=RequireInsights,
    db: AsyncSession = Depends(get_db),
):
    cache_key = f"insights:dispatch:{current_user.tenant_id}:{datetime.now(timezone.utc).strftime('%Y%m%d%H')}"

    if not force_refresh:
        cached = await _get_cached(cache_key)
        if cached:
            cached["cached"] = True
            return InsightOut(**cached)

    metrics = await _dispatch_metrics(db, current_user.tenant_id)
    narrative = _call_claude("dispatch/emergency response", metrics)

    result = InsightOut(
        module="dispatch",
        metrics=metrics,
        narrative=narrative,
        cached=False,
        generatedAt=datetime.now(timezone.utc).isoformat(),
    )
    await _set_cached(cache_key, result.model_dump())
    return result


@router.get("/claims", response_model=InsightOut)
async def claims_insights(
    force_refresh: bool = Query(False),
    current_user=RequireInsights,
    db: AsyncSession = Depends(get_db),
):
    cache_key = f"insights:claims:{current_user.tenant_id}:{datetime.now(timezone.utc).strftime('%Y%m%d%H')}"

    if not force_refresh:
        cached = await _get_cached(cache_key)
        if cached:
            cached["cached"] = True
            return InsightOut(**cached)

    metrics = await _claims_metrics(db, current_user.tenant_id)
    narrative = _call_claude("claims processing and medical aid", metrics)

    result = InsightOut(
        module="claims",
        metrics=metrics,
        narrative=narrative,
        cached=False,
        generatedAt=datetime.now(timezone.utc).isoformat(),
    )
    await _set_cached(cache_key, result.model_dump())
    return result


@router.get("/inventory", response_model=InsightOut)
async def inventory_insights(
    force_refresh: bool = Query(False),
    current_user=RequireInsights,
    db: AsyncSession = Depends(get_db),
):
    cache_key = f"insights:inventory:{current_user.tenant_id}:{datetime.now(timezone.utc).strftime('%Y%m%d%H')}"

    if not force_refresh:
        cached = await _get_cached(cache_key)
        if cached:
            cached["cached"] = True
            return InsightOut(**cached)

    metrics = await _inventory_metrics(db, current_user.tenant_id)
    narrative = _call_claude("inventory management", metrics)

    result = InsightOut(
        module="inventory",
        metrics=metrics,
        narrative=narrative,
        cached=False,
        generatedAt=datetime.now(timezone.utc).isoformat(),
    )
    await _set_cached(cache_key, result.model_dump())
    return result


@router.get("/overview", response_model=InsightOut)
async def overview_insights(
    force_refresh: bool = Query(False),
    current_user=RequireInsights,
    db: AsyncSession = Depends(get_db),
):
    cache_key = f"insights:overview:{current_user.tenant_id}:{datetime.now(timezone.utc).strftime('%Y%m%d%H')}"

    if not force_refresh:
        cached = await _get_cached(cache_key)
        if cached:
            cached["cached"] = True
            return InsightOut(**cached)

    dispatch = await _dispatch_metrics(db, current_user.tenant_id)
    claims = await _claims_metrics(db, current_user.tenant_id)
    inventory = await _inventory_metrics(db, current_user.tenant_id)

    metrics = {"dispatch": dispatch, "claims": claims, "inventory": inventory}
    narrative = _call_claude("overall EMS operations (executive overview)", metrics)

    result = InsightOut(
        module="overview",
        metrics=metrics,
        narrative=narrative,
        cached=False,
        generatedAt=datetime.now(timezone.utc).isoformat(),
    )
    await _set_cached(cache_key, result.model_dump())
    return result
