import asyncio
import logging
from collections import defaultdict
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone, date

import pytz
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.config import get_settings
from app.integrations.email_sender import send_email
from app.models.ambulance import Ambulance
from app.models.ambulance_item import AmbulanceItem
from app.models.base_item import BaseItem
from app.models.base_location import BaseLocation
from app.models.inventory_alert_email_log import InventoryAlertEmailLog
from app.models.inventory_batch import InventoryBatch
from app.models.holder_inventory_batch import HolderInventoryBatch
from app.models.inventory_item import InventoryItem
from app.models.jump_bag import JumpBag
from app.models.jump_bag_item import JumpBagItem
from app.models.user import User

logger = logging.getLogger(__name__)
settings = get_settings()


EXPIRING_SENTINEL_DATE = "2099-12-31"
INVENTORY_ROLES = ("inventory", "inventory_supervisor")


@dataclass(frozen=True)
class LowStockEntry:
    location: str
    item_id: str
    item_name: str
    qty: int
    min_stock: int
    unit: str


@dataclass(frozen=True)
class ExpiringEntry:
    location: str
    item_id: str
    item_name: str
    closest_expiry_date: str
    days_left: int
    expiring_qty: int
    unit: str


def _iso_date(d: date) -> str:
    return d.strftime("%Y-%m-%d")


def _days_left(closest_expiry_date: str, today: date) -> int:
    # ISO date so string parse is safe; treat as local midnight to avoid TZ drift.
    closest = datetime.strptime(closest_expiry_date, "%Y-%m-%d").date()
    return (closest - today).days


async def _fetch_active_inventory_users_by_tenant(db: AsyncSession) -> dict[str, list[User]]:
    res = await db.execute(
        select(User).where(
            User.role.in_(list(INVENTORY_ROLES)),
            User.is_active == True,  # noqa: E712
            User.tenant_id.isnot(None),
        )
    )
    users = res.scalars().all()
    by_tenant: dict[str, list[User]] = defaultdict(list)
    for u in users:
        by_tenant[str(u.tenant_id)].append(u)
    return by_tenant


async def _inventory_low_stock_entries(db: AsyncSession, tenant_id: str) -> list[LowStockEntry]:
    # Warehouse low stock: sum InventoryBatch quantities per item.
    agg = (
        select(
            InventoryBatch.item_id.label("item_id"),
            func.coalesce(func.sum(InventoryBatch.quantity), 0).label("qty"),
        )
        .where(InventoryBatch.tenant_id == tenant_id)
        .group_by(InventoryBatch.item_id)
        .subquery()
    )

    wh_q = (
        select(
            InventoryItem,
            func.coalesce(agg.c.qty, 0).label("warehouse_qty"),
        )
        .join(agg, InventoryItem.id == agg.c.item_id, isouter=True)
        .where(
            InventoryItem.tenant_id == tenant_id,
            InventoryItem.min_stock > 0,
        )
    )

    low: list[LowStockEntry] = []

    wh_rows = await db.execute(wh_q)
    for inv_item, warehouse_qty in wh_rows.all():
        inv_qty = int(warehouse_qty or 0)
        if inv_qty <= int(inv_item.min_stock):
            low.append(
                LowStockEntry(
                    location="Warehouse",
                    item_id=inv_item.id,
                    item_name=inv_item.name,
                    qty=inv_qty,
                    min_stock=int(inv_item.min_stock),
                    unit=inv_item.unit,
                )
            )

    # Base low stock: current BaseItem.quantity.
    base_res = await db.execute(
        select(BaseItem, BaseLocation.name, InventoryItem.min_stock, InventoryItem.unit, InventoryItem.name)
        .join(BaseLocation, BaseLocation.id == BaseItem.base_id)
        .join(InventoryItem, InventoryItem.id == BaseItem.item_id)
        .where(
            BaseLocation.tenant_id == tenant_id,
            InventoryItem.tenant_id == tenant_id,
            InventoryItem.min_stock > 0,
            BaseItem.quantity <= InventoryItem.min_stock,
        )
        .order_by(BaseItem.quantity.asc())
    )
    for bi, base_name, min_stock, unit, item_name in base_res.all():
        low.append(
            LowStockEntry(
                location=f"Base: {base_name}",
                item_id=str(bi.item_id),
                item_name=item_name,
                qty=int(bi.quantity),
                min_stock=int(min_stock),
                unit=unit,
            )
        )

    # Ambulance low stock: current AmbulanceItem.quantity.
    amb_res = await db.execute(
        select(AmbulanceItem, Ambulance.call_sign, InventoryItem.min_stock, InventoryItem.unit, InventoryItem.name)
        .join(Ambulance, Ambulance.id == AmbulanceItem.ambulance_id)
        .join(InventoryItem, InventoryItem.id == AmbulanceItem.item_id)
        .where(
            Ambulance.tenant_id == tenant_id,
            InventoryItem.tenant_id == tenant_id,
            InventoryItem.min_stock > 0,
            AmbulanceItem.quantity <= InventoryItem.min_stock,
        )
        .order_by(AmbulanceItem.quantity.asc())
    )
    for ai, call_sign, min_stock, unit, item_name in amb_res.all():
        low.append(
            LowStockEntry(
                location=f"Ambulance: {call_sign}",
                item_id=str(ai.item_id),
                item_name=item_name,
                qty=int(ai.quantity),
                min_stock=int(min_stock),
                unit=unit,
            )
        )

    # Jump bag low stock: current JumpBagItem.quantity.
    jb_res = await db.execute(
        select(JumpBagItem, JumpBag.name, InventoryItem.min_stock, InventoryItem.unit, InventoryItem.name)
        .join(JumpBag, JumpBag.id == JumpBagItem.jump_bag_id)
        .join(InventoryItem, InventoryItem.id == JumpBagItem.item_id)
        .where(
            JumpBag.tenant_id == tenant_id,
            InventoryItem.tenant_id == tenant_id,
            InventoryItem.min_stock > 0,
            JumpBagItem.quantity <= InventoryItem.min_stock,
        )
        .order_by(JumpBagItem.quantity.asc())
    )
    for jbi, bag_name, min_stock, unit, item_name in jb_res.all():
        low.append(
            LowStockEntry(
                location=f"Jump Bag: {bag_name}",
                item_id=str(jbi.item_id),
                item_name=item_name,
                qty=int(jbi.quantity),
                min_stock=int(min_stock),
                unit=unit,
            )
        )

    return low


async def _inventory_expiring_entries(db: AsyncSession, tenant_id: str, window_days: int) -> list[ExpiringEntry]:
    today = datetime.now(timezone.utc).astimezone(pytz.timezone(settings.timezone)).date()
    end_date = today + timedelta(days=window_days)
    start_str = _iso_date(today)
    end_str = _iso_date(end_date)

    entries: list[ExpiringEntry] = []

    def _closest_from_sorted(batches: list[HolderInventoryBatch | InventoryBatch], expiry_getter):
        if not batches:
            return None
        # Already ordered asc by expiry_date by our queries.
        closest_exp = expiry_getter(batches[0])
        return closest_exp

    # Warehouse expiring soon: InventoryBatch
    wh_batches_res = await db.execute(
        select(InventoryBatch, InventoryItem.name, InventoryItem.unit, InventoryItem.id)
        .join(InventoryItem, InventoryItem.id == InventoryBatch.item_id)
        .where(
            InventoryBatch.tenant_id == tenant_id,
            InventoryBatch.quantity > 0,
            InventoryBatch.expiry_date != EXPIRING_SENTINEL_DATE,
            InventoryBatch.expiry_date >= start_str,
            InventoryBatch.expiry_date <= end_str,
        )
        .order_by(InventoryBatch.expiry_date.asc())
    )
    wh_rows = wh_batches_res.all()
    wh_by_item: dict[str, dict] = {}
    for batch, item_name, unit, item_id in wh_rows:
        item_id = str(item_id)
        if item_id not in wh_by_item:
            wh_by_item[item_id] = {
                "item_name": item_name,
                "unit": unit,
                "closest_expiry_date": str(batch.expiry_date),
                "expiring_qty": 0,
            }
        wh_by_item[item_id]["expiring_qty"] += int(batch.quantity)

    for item_id, payload in wh_by_item.items():
        closest = payload["closest_expiry_date"]
        days_left = _days_left(closest, today)
        if days_left >= 0:
            entries.append(
                ExpiringEntry(
                    location="Warehouse",
                    item_id=item_id,
                    item_name=payload["item_name"],
                    closest_expiry_date=closest,
                    days_left=days_left,
                    expiring_qty=int(payload["expiring_qty"]),
                    unit=str(payload["unit"]),
                )
            )

    # Holder expiring soon: HolderInventoryBatch (base / ambulance / jump_bag)
    holder_batches_res = await db.execute(
        select(
            HolderInventoryBatch,
            InventoryItem.name,
            InventoryItem.unit,
            InventoryItem.id,
        )
        .where(
            HolderInventoryBatch.tenant_id == tenant_id,
            HolderInventoryBatch.quantity > 0,
            HolderInventoryBatch.expiry_date != EXPIRING_SENTINEL_DATE,
            HolderInventoryBatch.expiry_date >= start_str,
            HolderInventoryBatch.expiry_date <= end_str,
        )
        .join(InventoryItem, InventoryItem.id == HolderInventoryBatch.item_id)
        .order_by(HolderInventoryBatch.holder_type.asc(), HolderInventoryBatch.holder_id.asc(), HolderInventoryBatch.expiry_date.asc())
    )

    holder_rows = holder_batches_res.all()
    holder_by_key: dict[tuple[str, str, str], dict] = {}
    # key = (holder_type, holder_id, item_id)
    for hib, item_name, unit, item_id in holder_rows:
        key = (str(hib.holder_type), str(hib.holder_id), str(item_id))
        if key not in holder_by_key:
            holder_by_key[key] = {
                "holder_type": hib.holder_type,
                "holder_id": str(hib.holder_id),
                "item_id": str(item_id),
                "item_name": item_name,
                "closest_expiry_date": str(hib.expiry_date),
                "unit": str(unit),
                "expiring_qty": 0,
            }
        holder_by_key[key]["expiring_qty"] += int(hib.quantity)

    # Resolve holder_id → human label.
    # Because dataset is small, resolving per entry is OK.
    base_ids = {k[1] for k in holder_by_key.keys() if k[0] == "base"}
    amb_ids = {k[1] for k in holder_by_key.keys() if k[0] == "ambulance"}
    jb_ids = {k[1] for k in holder_by_key.keys() if k[0] == "jump_bag"}

    base_name_map: dict[str, str] = {}
    if base_ids:
        res = await db.execute(select(BaseLocation.id, BaseLocation.name).where(BaseLocation.id.in_(base_ids)))
        for row in res.all():
            base_name_map[str(row[0])] = row[1]

    amb_call_map: dict[str, str] = {}
    if amb_ids:
        res = await db.execute(select(Ambulance.id, Ambulance.call_sign).where(Ambulance.id.in_(amb_ids)))
        for row in res.all():
            amb_call_map[str(row[0])] = row[1]

    jb_name_map: dict[str, str] = {}
    if jb_ids:
        res = await db.execute(select(JumpBag.id, JumpBag.name).where(JumpBag.id.in_(jb_ids)))
        for row in res.all():
            jb_name_map[str(row[0])] = row[1]

    for (_holder_type, holder_id, _item_id), payload in holder_by_key.items():
        holder_type = str(payload["holder_type"])
        location = "Unknown location"
        if holder_type == "base":
            location = f"Base: {base_name_map.get(holder_id, holder_id)}"
        elif holder_type == "ambulance":
            location = f"Ambulance: {amb_call_map.get(holder_id, holder_id)}"
        elif holder_type == "jump_bag":
            location = f"Jump Bag: {jb_name_map.get(holder_id, holder_id)}"
        entries.append(
            ExpiringEntry(
                location=location,
                item_id=str(payload["item_id"]),
                item_name=payload["item_name"],
                closest_expiry_date=payload["closest_expiry_date"],
                days_left=_days_left(payload["closest_expiry_date"], today),
                expiring_qty=int(payload["expiring_qty"]),
                unit=str(payload["unit"]),
            )
        )

    return entries


async def _build_inventory_alert_email_body(
    tenant_id: str,
    today: date,
    low_entries: list[LowStockEntry],
    expiring_entries: list[ExpiringEntry],
    expiring_window_days: int,
) -> str:
    lines: list[str] = []
    lines.append(f"MARS EMS Inventory Alerts — {today.isoformat()}")
    lines.append(f"Tenant: {tenant_id}")
    lines.append("")
    lines.append(f"Window: Expiring within {expiring_window_days} days (closest expiry shown).")
    lines.append("")

    if low_entries:
        lines.append("LOW STOCK (qty <= min stock)")
        for e in sorted(low_entries, key=lambda x: (x.qty, x.min_stock, x.location))[:50]:
            lines.append(f"- {e.location}: {e.item_name} ({e.item_id}) — {e.qty} {e.unit} (min: {e.min_stock})")
        if len(low_entries) > 50:
            lines.append(f"...and {len(low_entries) - 50} more low-stock items.")
        lines.append("")
    else:
        lines.append("LOW STOCK: None")
        lines.append("")

    if expiring_entries:
        lines.append("EXPIRING SOON (within window)")
        for e in sorted(expiring_entries, key=lambda x: (x.days_left, x.location, x.item_name))[:50]:
            lines.append(
                f"- {e.location}: {e.item_name} ({e.item_id}) — closest {e.closest_expiry_date} ({e.days_left} days left), qty in window: {e.expiring_qty} {e.unit}"
            )
        if len(expiring_entries) > 50:
            lines.append(f"...and {len(expiring_entries) - 50} more expiring items.")
        lines.append("")
    else:
        lines.append("EXPIRING SOON: None")
        lines.append("")

    lines.append("This is an automated daily notification from the MARS EMS system.")
    return "\n".join(lines)


async def send_inventory_alert_emails(session_factory: async_sessionmaker) -> None:
    """
    Send one email per tenant to all active inventory recipients (inventory officers + supervisor).
    """
    tz = pytz.timezone(settings.timezone)
    now_local = datetime.now(tz)
    today = now_local.date()

    async with session_factory() as db:
        by_tenant = await _fetch_active_inventory_users_by_tenant(db)
        if not by_tenant:
            logger.info("[INVENTORY-EMAIL] No active inventory recipients found.")
            return

        for tenant_id, users in by_tenant.items():
            existing = await db.execute(
                select(InventoryAlertEmailLog).where(
                    InventoryAlertEmailLog.tenant_id == tenant_id,
                    InventoryAlertEmailLog.sent_for_date == today,
                )
            )
            if existing.scalar_one_or_none():
                continue  # already sent for this tenant/date

            # Compute alerts for tenant.
            window_days = int(settings.inventory_alerts_expiring_window_days)
            low_entries = await _inventory_low_stock_entries(db, tenant_id)
            expiring_entries = await _inventory_expiring_entries(db, tenant_id, window_days)

            # Compose & send.
            recipient_emails = [u.email for u in users if u.email]
            if not recipient_emails:
                continue

            subject = f"MARS EMS Inventory Alerts — {today.isoformat()}"
            body = await _build_inventory_alert_email_body(
                tenant_id=tenant_id,
                today=today,
                low_entries=low_entries,
                expiring_entries=expiring_entries,
                expiring_window_days=window_days,
            )

            sent_ok = await send_email(recipient_emails, subject, body)
            if not sent_ok:
                # Don't log to avoid marking the day as already sent if the SMTP send fails.
                continue

            db.add(
                InventoryAlertEmailLog(
                    tenant_id=tenant_id,
                    sent_for_date=today,
                    recipient_count=len(recipient_emails),
                )
            )
            await db.commit()

            logger.info(f"[INVENTORY-EMAIL] Sent daily alert email for tenant={tenant_id} to {len(recipient_emails)} recipients.")


async def start_inventory_alert_email_loop(session_factory: async_sessionmaker) -> None:
    """
    Background loop that sends the daily inventory alert email at the configured hour/minute.
    """
    tz = pytz.timezone(settings.timezone)
    hour = int(settings.inventory_alerts_email_hour)
    minute = int(settings.inventory_alerts_email_minute)

    logger.info(f"[INVENTORY-EMAIL] Starting daily inventory email loop at {hour:02d}:{minute:02d} {settings.timezone}.")

    while True:
        try:
            now_local = datetime.now(tz)
            next_run = now_local.replace(hour=hour, minute=minute, second=0, microsecond=0)
            if next_run <= now_local:
                next_run = next_run + timedelta(days=1)

            sleep_seconds = (next_run - now_local).total_seconds()
            await asyncio.sleep(sleep_seconds)
            await send_inventory_alert_emails(session_factory)
        except asyncio.CancelledError:
            logger.info("[INVENTORY-EMAIL] Daily inventory email loop cancelled.")
            return
        except Exception:
            logger.exception("[INVENTORY-EMAIL] Daily inventory email loop error (will retry tomorrow).")
            await asyncio.sleep(60)

