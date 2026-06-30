import uuid

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import RequireAny, require_roles
from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.database import get_db
from app.models.base_item import BaseItem
from app.models.base_location import BaseLocation
from app.models.ambulance import Ambulance
from app.models.ambulance_item import AmbulanceItem
from app.models.inventory_movement import InventoryMovement
from app.models.inventory_event import InventoryEvent
from app.models.incident import Incident
from app.models.user import User
from app.models.jump_bag import JumpBag
from app.models.jump_bag_item import JumpBagItem
from app.models.inventory_item import InventoryItem
from app.models.inventory_batch import InventoryBatch
from app.models.holder_inventory_batch import HolderInventoryBatch
from app.models.inventory_transfer_request import InventoryTransferRequest
from app.schemas.base_inventory import BaseItemOut, BaseLocationOut
from app.schemas.holder_inventory import (
    AdjustHolderItemRequest,
    BatchOut,
    HolderItemOut,
    HolderDisposeRequest,
    HolderUsageRequest,
    TransferRequest,
    TransferRequestOut,
)
from app.schemas.jump_bag import (
    InventoryDispatchRequest,
    JumpBagCreate,
    JumpBagItemOut,
    JumpBagOut,
)
from app.schemas.inventory import (
    InventoryItemCreate,
    InventoryItemOut,
    InventoryRestockRequest,
)

router = APIRouter()


def _non_negative(value: int) -> int:
    return value if value >= 0 else 0


def _parse_dt(value: str) -> datetime:
    try:
        # Accept either full ISO (2026-04-07T10:00:00Z) or date-only (2026-04-07)
        if len(value) == 10:
            return datetime.fromisoformat(value + "T00:00:00").replace(tzinfo=timezone.utc)
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except Exception as e:
        raise ValidationError(f"Invalid datetime: {value}") from e


def _event_sign_for_kind(kind: str, event: InventoryEvent) -> int:
    """
    Returns signed quantity delta for a location-kind balance.
    - For transfers/procurement: destination adds, source subtracts.
    - For usage/disposal: source subtracts.
    - For snapshots: destination adds as baseline.
    """
    if event.event_type == "snapshot":
        return event.quantity if event.destination_type == kind else 0
    if event.event_type == "procurement":
        return event.quantity if kind == "warehouse" else 0
    if event.event_type == "transfer":
        delta = 0
        if event.source_type == kind:
            delta -= event.quantity
        if event.destination_type == kind:
            delta += event.quantity
        return delta
    if event.event_type in {"usage", "disposal"}:
        return -event.quantity if event.source_type == kind else 0
    return 0


@router.get("/items", response_model=list[InventoryItemOut])
async def get_inventory_items(
    low_stock_only: bool = Query(False),
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    query = select(InventoryItem).where(InventoryItem.tenant_id == current_user.tenant_id)
    if low_stock_only:
        query = query.where(InventoryItem.current_stock <= InventoryItem.min_stock)
    query = query.order_by(InventoryItem.name)
    result = await db.execute(query)
    items = result.scalars().all()
    return [InventoryItemOut.from_orm_item(i) for i in items]


@router.get(
    "/reports/stock-history",
    dependencies=[Depends(require_roles("inventory_supervisor", "inventory", "admin", "platform_admin"))],
)
async def stock_history_report(
    start: str = Query(...),
    end: str = Query(...),
    includeWarehouse: bool = Query(True),
    includeBases: bool = Query(True),
    includeAmbulances: bool = Query(True),
    includeJumpBags: bool = Query(True),
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    start_dt = _parse_dt(start)
    end_dt = _parse_dt(end)
    if end_dt <= start_dt:
        raise ValidationError("end must be after start")

    kinds: list[str] = []
    if includeWarehouse:
        kinds.append("warehouse")
    if includeBases:
        kinds.append("base")
    if includeAmbulances:
        kinds.append("ambulance")
    if includeJumpBags:
        kinds.append("jump_bag")
    if not kinds:
        raise ValidationError("At least one include* must be true")

    # Fetch events up to end (needed to compute end balances).
    ev_res = await db.execute(
        select(InventoryEvent)
        .where(
            InventoryEvent.tenant_id == current_user.tenant_id,
            InventoryEvent.created_at <= end_dt,
        )
        .order_by(InventoryEvent.created_at)
    )
    events: list[InventoryEvent] = list(ev_res.scalars().all())

    # Helper: pick baseline snapshot per (kind,item) as latest snapshot before a cutoff.
    def build_baseline(cutoff: datetime) -> dict[tuple[str, str], tuple[datetime, int]]:
        latest: dict[tuple[str, str], tuple[datetime, int]] = {}
        for e in events:
            if e.created_at > cutoff:
                break
            if e.event_type != "snapshot":
                continue
            if not e.destination_type or e.destination_type not in kinds:
                continue
            key = (e.destination_type, e.item_id)
            prev = latest.get(key)
            if prev is None or e.created_at > prev[0]:
                latest[key] = (e.created_at, e.quantity)
        return latest

    baseline_start = build_baseline(start_dt)
    baseline_end = build_baseline(end_dt)

    # Aggregate deltas between baseline timestamp and cutoff.
    def accumulate_from(baseline: dict[tuple[str, str], tuple[datetime, int]], cutoff: datetime) -> dict[tuple[str, str], int]:
        totals: dict[tuple[str, str], int] = {}
        # Initialize totals with baseline quantities.
        for (kind, item_id), (_ts, qty) in baseline.items():
            totals[(kind, item_id)] = qty
        for e in events:
            if e.created_at > cutoff:
                break
            for kind in kinds:
                key = (kind, e.item_id)
                base_ts = baseline.get((kind, e.item_id), (datetime.min.replace(tzinfo=timezone.utc), 0))[0]
                if e.created_at <= base_ts:
                    continue
                delta = _event_sign_for_kind(kind, e)
                if delta:
                    totals[key] = totals.get(key, 0) + delta
        return totals

    start_bal = accumulate_from(baseline_start, start_dt)
    end_bal = accumulate_from(baseline_end, end_dt)

    # Activity within range.
    activity: dict[tuple[str, str], dict[str, int]] = {}
    usage_breakdown: list[dict] = []
    disposed_breakdown: list[dict] = []

    # Build label maps for holders for nicer breakdown.
    base_map = {b.id: b.name for b in (await db.execute(select(BaseLocation).where(BaseLocation.tenant_id == current_user.tenant_id))).scalars().all()}
    amb_map = {a.id: a.call_sign for a in (await db.execute(select(Ambulance).where(Ambulance.tenant_id == current_user.tenant_id))).scalars().all()}
    bag_map = {j.id: j.name for j in (await db.execute(select(JumpBag).where(JumpBag.tenant_id == current_user.tenant_id))).scalars().all()}

    def holder_label(ht: str | None, hid: str | None) -> str:
        if not ht or not hid:
            return ""
        if ht == "base":
            return f"Base: {base_map.get(hid, hid)}"
        if ht == "ambulance":
            return f"Ambulance: {amb_map.get(hid, hid)}"
        if ht == "jump_bag":
            return f"Jump Bag: {bag_map.get(hid, hid)}"
        if ht == "warehouse":
            return "Warehouse"
        return f"{ht}: {hid}"

    for e in events:
        if e.created_at < start_dt or e.created_at > end_dt:
            continue
        for kind in kinds:
            key = (kind, e.item_id)
            if key not in activity:
                activity[key] = {"transfer_in": 0, "transfer_out": 0, "procurement_in": 0, "usage_out": 0, "disposal_out": 0}
            if e.event_type == "procurement" and kind == "warehouse":
                activity[key]["procurement_in"] += e.quantity
            elif e.event_type == "transfer":
                if e.destination_type == kind:
                    activity[key]["transfer_in"] += e.quantity
                if e.source_type == kind:
                    activity[key]["transfer_out"] += e.quantity
            elif e.event_type == "usage" and e.source_type == kind:
                activity[key]["usage_out"] += e.quantity
                usage_breakdown.append(
                    {
                        "itemId": e.item_id,
                        "kind": kind,
                        "holder": holder_label(e.source_type, e.source_id),
                        "incidentId": e.incident_id,
                        "quantity": e.quantity,
                        "at": e.created_at.isoformat(),
                    }
                )
            elif e.event_type == "disposal" and e.source_type == kind:
                activity[key]["disposal_out"] += e.quantity
                disposed_breakdown.append(
                    {
                        "itemId": e.item_id,
                        "kind": kind,
                        "holder": holder_label(e.source_type, e.source_id),
                        "quantity": e.quantity,
                        "at": e.created_at.isoformat(),
                        "notes": e.notes,
                    }
                )

    # Map item names/sku/unit for display
    items_res = await db.execute(select(InventoryItem).where(InventoryItem.tenant_id == current_user.tenant_id))
    items = items_res.scalars().all()
    item_map = {i.id: i for i in items}

    rows: list[dict] = []
    for kind in kinds:
        for item_id, it in item_map.items():
            start_qty = _non_negative(start_bal.get((kind, item_id), 0))
            end_qty = _non_negative(end_bal.get((kind, item_id), 0))
            act = activity.get((kind, item_id), {"transfer_in": 0, "transfer_out": 0, "procurement_in": 0, "usage_out": 0, "disposal_out": 0})
            # Only include rows that have any signal.
            if start_qty == 0 and end_qty == 0 and all(v == 0 for v in act.values()):
                continue
            rows.append(
                {
                    "kind": kind,
                    "itemId": item_id,
                    "itemName": it.name,
                    "sku": it.sku,
                    "unit": it.unit,
                    "startQty": start_qty,
                    "procuredIn": act["procurement_in"],
                    "transferIn": act["transfer_in"],
                    "transferOut": act["transfer_out"],
                    "usedOut": act["usage_out"],
                    "disposedOut": act["disposal_out"],
                    "endQty": end_qty,
                }
            )

    return {
        "start": start_dt.isoformat(),
        "end": end_dt.isoformat(),
        "rows": rows,
        "usage": usage_breakdown,
        "disposed": disposed_breakdown,
    }


@router.post(
    "/items",
    response_model=InventoryItemOut,
    dependencies=[Depends(require_roles("inventory", "admin", "platform_admin"))],
)
async def create_inventory_item(
    payload: InventoryItemCreate,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    sku_exists = await db.execute(
        select(InventoryItem).where(
            InventoryItem.sku == payload.sku,
            InventoryItem.tenant_id == current_user.tenant_id,
        )
    )
    if sku_exists.scalar_one_or_none():
        raise ConflictError("Inventory item with this SKU already exists")

    count_result = await db.execute(
        select(func.count()).select_from(InventoryItem).where(
            InventoryItem.tenant_id == current_user.tenant_id
        )
    )
    item_count = count_result.scalar_one() or 0
    new_id = f"INV{item_count + 1:03d}"

    item = InventoryItem(
        name=payload.name,
        sku=payload.sku,
        category=payload.category,
        current_stock=payload.currentStock,
        min_stock=payload.minStock,
        max_stock=payload.maxStock,
        unit=payload.unit,
        expiry_date=payload.expiryDate,
        location=payload.location,
        supplier=payload.supplier,
        cost=payload.cost,
        tenant_id=current_user.tenant_id,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return InventoryItemOut.from_orm_item(item)


@router.post(
    "/items/{item_id}/restock",
    response_model=InventoryItemOut,
    dependencies=[Depends(require_roles("inventory", "admin", "platform_admin"))],
)
async def restock_inventory_item(
    item_id: str,
    payload: InventoryRestockRequest,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(InventoryItem).where(
            InventoryItem.id == item_id,
            InventoryItem.tenant_id == current_user.tenant_id,
        )
    )
    item = result.scalar_one_or_none()
    if not item:
        raise NotFoundError("Inventory item")

    item.current_stock += payload.quantity
    await db.commit()
    await db.refresh(item)
    return InventoryItemOut.from_orm_item(item)

@router.get("/bases", response_model=list[BaseLocationOut])
async def get_bases(
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(BaseLocation)
        .where(BaseLocation.tenant_id == current_user.tenant_id)
        .order_by(BaseLocation.name)
    )
    bases = res.scalars().all()
    return [BaseLocationOut.from_orm_base(b) for b in bases]


@router.get("/bases/{base_id}/items", response_model=list[BaseItemOut])
async def get_base_items(
    base_id: str,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    base_res = await db.execute(
        select(BaseLocation).where(BaseLocation.id == base_id, BaseLocation.tenant_id == current_user.tenant_id)
    )
    base = base_res.scalar_one_or_none()
    if not base:
        raise NotFoundError("Base")

    items_res = await db.execute(select(BaseItem).where(BaseItem.base_id == base_id))
    rows = items_res.scalars().all()
    return [BaseItemOut(itemId=r.item_id, quantity=_non_negative(r.quantity), lastUpdated=r.last_updated.isoformat()) for r in rows]


@router.post(
    "/bases/{base_id}/items/adjust",
    response_model=list[HolderItemOut],
    dependencies=[Depends(require_roles("inventory", "admin", "platform_admin"))],
)
async def adjust_base_item(
    base_id: str,
    payload: AdjustHolderItemRequest,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    base_res = await db.execute(
        select(BaseLocation).where(BaseLocation.id == base_id, BaseLocation.tenant_id == current_user.tenant_id)
    )
    base = base_res.scalar_one_or_none()
    if not base:
        raise NotFoundError("Base")

    inv_res = await db.execute(
        select(InventoryItem).where(
            InventoryItem.id == payload.itemId,
            InventoryItem.tenant_id == current_user.tenant_id,
        )
    )
    inv_item = inv_res.scalar_one_or_none()
    if not inv_item:
        raise NotFoundError("Inventory item")

    row_res = await db.execute(
        select(BaseItem).where(BaseItem.base_id == base_id, BaseItem.item_id == payload.itemId)
    )
    row = row_res.scalar_one_or_none()
    if not row:
        row = BaseItem(id=str(uuid.uuid4()), base_id=base_id, item_id=payload.itemId, quantity=0)
        db.add(row)

    if payload.action == "add":
        row.quantity += payload.quantity
    elif payload.action == "remove":
        if row.quantity < payload.quantity:
            raise ValidationError("Insufficient quantity at base")
        row.quantity -= payload.quantity
    else:
        raise ValidationError("action must be 'add' or 'remove'")

    await db.commit()

    items_res = await db.execute(select(BaseItem).where(BaseItem.base_id == base_id))
    rows = items_res.scalars().all()
    return [HolderItemOut(itemId=r.item_id, quantity=_non_negative(r.quantity), lastUpdated=r.last_updated.isoformat()) for r in rows]


@router.get("/ambulances", response_model=list[dict])
async def get_ambulances_for_inventory(
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Ambulance)
        .where(Ambulance.tenant_id == current_user.tenant_id)
        .order_by(Ambulance.id)
    )
    ambs = res.scalars().all()
    return [{"id": a.id, "callSign": a.call_sign, "base": a.base, "status": a.status} for a in ambs]


@router.get("/ambulances/{ambulance_id}/items", response_model=list[HolderItemOut])
async def get_ambulance_items(
    ambulance_id: str,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    amb_res = await db.execute(
        select(Ambulance).where(Ambulance.id == ambulance_id, Ambulance.tenant_id == current_user.tenant_id)
    )
    amb = amb_res.scalar_one_or_none()
    if not amb:
        raise NotFoundError("Ambulance")

    items_res = await db.execute(select(AmbulanceItem).where(AmbulanceItem.ambulance_id == ambulance_id))
    rows = items_res.scalars().all()
    return [HolderItemOut(itemId=r.item_id, quantity=_non_negative(r.quantity), lastUpdated=r.last_updated.isoformat()) for r in rows]


@router.post(
    "/ambulances/{ambulance_id}/items/adjust",
    response_model=list[HolderItemOut],
    dependencies=[Depends(require_roles("inventory", "admin", "platform_admin"))],
)
async def adjust_ambulance_item(
    ambulance_id: str,
    payload: AdjustHolderItemRequest,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    amb_res = await db.execute(
        select(Ambulance).where(Ambulance.id == ambulance_id, Ambulance.tenant_id == current_user.tenant_id)
    )
    amb = amb_res.scalar_one_or_none()
    if not amb:
        raise NotFoundError("Ambulance")

    inv_res = await db.execute(
        select(InventoryItem).where(
            InventoryItem.id == payload.itemId,
            InventoryItem.tenant_id == current_user.tenant_id,
        )
    )
    inv_item = inv_res.scalar_one_or_none()
    if not inv_item:
        raise NotFoundError("Inventory item")

    row_res = await db.execute(
        select(AmbulanceItem).where(AmbulanceItem.ambulance_id == ambulance_id, AmbulanceItem.item_id == payload.itemId)
    )
    row = row_res.scalar_one_or_none()
    if not row:
        row = AmbulanceItem(id=str(uuid.uuid4()), ambulance_id=ambulance_id, item_id=payload.itemId, quantity=0)
        db.add(row)

    if payload.action == "add":
        row.quantity += payload.quantity
    elif payload.action == "remove":
        if row.quantity < payload.quantity:
            raise ValidationError("Insufficient quantity on ambulance")
        row.quantity -= payload.quantity
    else:
        raise ValidationError("action must be 'add' or 'remove'")

    await db.commit()

    items_res = await db.execute(select(AmbulanceItem).where(AmbulanceItem.ambulance_id == ambulance_id))
    rows = items_res.scalars().all()
    return [HolderItemOut(itemId=r.item_id, quantity=_non_negative(r.quantity), lastUpdated=r.last_updated.isoformat()) for r in rows]


@router.get("/jump-bags", response_model=list[JumpBagOut])
async def get_jump_bags(
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(JumpBag)
        .where(JumpBag.tenant_id == current_user.tenant_id)
        .order_by(JumpBag.id)
    )
    bags = result.scalars().all()
    return [JumpBagOut.from_orm_bag(b) for b in bags]


@router.post(
    "/jump-bags",
    response_model=JumpBagOut,
    dependencies=[Depends(require_roles("inventory", "admin", "platform_admin"))],
)
async def create_jump_bag(
    payload: JumpBagCreate,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    count_result = await db.execute(
        select(func.count()).select_from(JumpBag).where(JumpBag.tenant_id == current_user.tenant_id)
    )
    bag_count = count_result.scalar_one() or 0
    new_id = f"JB{bag_count + 1:03d}"

    bag = JumpBag(
        id=new_id,
        name=payload.name,
        base=payload.base,
        status=payload.status,
        tenant_id=current_user.tenant_id,
    )
    db.add(bag)
    await db.commit()
    await db.refresh(bag)
    return JumpBagOut.from_orm_bag(bag)


@router.get("/jump-bags/{jump_bag_id}/items", response_model=list[JumpBagItemOut])
async def get_jump_bag_items(
    jump_bag_id: str,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    bag_res = await db.execute(
        select(JumpBag).where(JumpBag.id == jump_bag_id, JumpBag.tenant_id == current_user.tenant_id)
    )
    bag = bag_res.scalar_one_or_none()
    if not bag:
        raise NotFoundError("Jump bag")

    items_res = await db.execute(select(JumpBagItem).where(JumpBagItem.jump_bag_id == jump_bag_id))
    rows = items_res.scalars().all()
    return [
        JumpBagItemOut(itemId=r.item_id, quantity=_non_negative(r.quantity), lastUpdated=r.last_updated.isoformat())
        for r in rows
    ]


@router.post(
    "/jump-bags/{jump_bag_id}/items/adjust",
    response_model=list[HolderItemOut],
    dependencies=[Depends(require_roles("inventory", "admin", "platform_admin"))],
)
async def adjust_jump_bag_item(
    jump_bag_id: str,
    payload: AdjustHolderItemRequest,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    bag_res = await db.execute(
        select(JumpBag).where(JumpBag.id == jump_bag_id, JumpBag.tenant_id == current_user.tenant_id)
    )
    bag = bag_res.scalar_one_or_none()
    if not bag:
        raise NotFoundError("Jump bag")

    inv_res = await db.execute(
        select(InventoryItem).where(
            InventoryItem.id == payload.itemId,
            InventoryItem.tenant_id == current_user.tenant_id,
        )
    )
    inv_item = inv_res.scalar_one_or_none()
    if not inv_item:
        raise NotFoundError("Inventory item")

    row_res = await db.execute(
        select(JumpBagItem).where(JumpBagItem.jump_bag_id == jump_bag_id, JumpBagItem.item_id == payload.itemId)
    )
    row = row_res.scalar_one_or_none()
    if not row:
        row = JumpBagItem(id=str(uuid.uuid4()), jump_bag_id=jump_bag_id, item_id=payload.itemId, quantity=0)
        db.add(row)

    if payload.action == "add":
        row.quantity += payload.quantity
    elif payload.action == "remove":
        if row.quantity < payload.quantity:
            raise ValidationError("Insufficient quantity in jump bag")
        row.quantity -= payload.quantity
    else:
        raise ValidationError("action must be 'add' or 'remove'")

    await db.commit()

    items_res = await db.execute(select(JumpBagItem).where(JumpBagItem.jump_bag_id == jump_bag_id))
    rows = items_res.scalars().all()
    return [HolderItemOut(itemId=r.item_id, quantity=_non_negative(r.quantity), lastUpdated=r.last_updated.isoformat()) for r in rows]

@router.post(
    "/dispatch",
    response_model=list[InventoryItemOut],
    dependencies=[Depends(require_roles("inventory", "admin", "platform_admin"))],
)
async def dispatch_inventory(
    payload: InventoryDispatchRequest,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    if payload.destinationType != "jump_bag":
        raise ValidationError("Only destinationType='jump_bag' is supported right now")

    bag_res = await db.execute(
        select(JumpBag).where(JumpBag.id == payload.destinationId, JumpBag.tenant_id == current_user.tenant_id)
    )
    bag = bag_res.scalar_one_or_none()
    if not bag:
        raise NotFoundError("Jump bag")

    updated_items: list[InventoryItem] = []
    for line in payload.items:
        inv_res = await db.execute(
            select(InventoryItem).where(
                InventoryItem.id == line.itemId,
                InventoryItem.tenant_id == current_user.tenant_id,
            )
        )
        inv_item = inv_res.scalar_one_or_none()
        if not inv_item:
            raise NotFoundError("Inventory item")
        if inv_item.current_stock < line.quantity:
            raise ValidationError(f"Insufficient stock for item {inv_item.id}")

        # decrement central stock
        inv_item.current_stock = _non_negative(inv_item.current_stock - line.quantity)
        updated_items.append(inv_item)

        # increment jump bag stock
        jbi_res = await db.execute(
            select(JumpBagItem).where(
                JumpBagItem.jump_bag_id == bag.id,
                JumpBagItem.item_id == inv_item.id,
            )
        )
        jbi = jbi_res.scalar_one_or_none()
        if not jbi:
            jbi = JumpBagItem(
                id=str(uuid.uuid4()),
                jump_bag_id=bag.id,
                item_id=inv_item.id,
                quantity=0,
            )
            db.add(jbi)
        jbi.quantity += line.quantity

        # log movement
        db.add(
            InventoryMovement(
                id=str(uuid.uuid4()),
                tenant_id=current_user.tenant_id,
                item_id=inv_item.id,
                quantity=line.quantity,
                source_type="warehouse",
                source_id=None,
                destination_type="jump_bag",
                destination_id=bag.id,
                notes=payload.notes,
                created_by=str(getattr(current_user, "id", "")) or None,
            )
        )

    await db.commit()
    for inv_item in updated_items:
        await db.refresh(inv_item)
    return [InventoryItemOut.from_orm_item(i) for i in updated_items]


def _validate_holder_type(t: str) -> None:
    if t not in {"base", "ambulance", "jump_bag"}:
        raise ValidationError("holder type must be one of: base, ambulance, jump_bag")


def _validate_source_type(t: str) -> None:
    if t not in {"warehouse", "base", "ambulance", "jump_bag", "procurement"}:
        raise ValidationError("sourceType must be one of: warehouse, base, ambulance, jump_bag, procurement")


def _validate_destination_type(t: str) -> None:
    if t not in {"warehouse", "base", "ambulance", "jump_bag"}:
        raise ValidationError("destinationType must be one of: warehouse, base, ambulance, jump_bag")


async def _decrement_holder_aggregate(
    db: AsyncSession,
    holder_type: str,
    holder_id: str,
    item_id: str,
    qty: int,
) -> None:
    if holder_type == "base":
        agg_res = await db.execute(select(BaseItem).where(BaseItem.base_id == holder_id, BaseItem.item_id == item_id))
        agg = agg_res.scalar_one_or_none()
        if not agg or agg.quantity < qty:
            raise ValidationError("Insufficient quantity at base")
        agg.quantity = _non_negative(agg.quantity - qty)
    elif holder_type == "ambulance":
        agg_res = await db.execute(
            select(AmbulanceItem).where(AmbulanceItem.ambulance_id == holder_id, AmbulanceItem.item_id == item_id)
        )
        agg = agg_res.scalar_one_or_none()
        if not agg or agg.quantity < qty:
            raise ValidationError("Insufficient quantity on ambulance")
        agg.quantity = _non_negative(agg.quantity - qty)
    elif holder_type == "jump_bag":
        agg_res = await db.execute(
            select(JumpBagItem).where(JumpBagItem.jump_bag_id == holder_id, JumpBagItem.item_id == item_id)
        )
        agg = agg_res.scalar_one_or_none()
        if not agg or agg.quantity < qty:
            raise ValidationError("Insufficient quantity in jump bag")
        agg.quantity = _non_negative(agg.quantity - qty)
    else:
        raise ValidationError("holder type must be one of: base, ambulance, jump_bag")


async def _consume_holder_batches_fefo(
    db: AsyncSession,
    tenant_id: str | None,
    holder_type: str,
    holder_id: str,
    item_id: str,
    qty: int,
    *,
    expiry_date: str | None = None,
) -> list[tuple[str, str, int]]:
    """
    Decrement HolderInventoryBatch rows for this holder/item.
    Returns list of (batch_id, expiry_date, consumed_qty).
    """
    if qty <= 0:
        return []

    q = select(HolderInventoryBatch).where(
        HolderInventoryBatch.tenant_id == tenant_id,
        HolderInventoryBatch.holder_type == holder_type,
        HolderInventoryBatch.holder_id == holder_id,
        HolderInventoryBatch.item_id == item_id,
        HolderInventoryBatch.quantity > 0,
    )
    if expiry_date:
        q = q.where(HolderInventoryBatch.expiry_date == expiry_date)
    q = q.order_by(HolderInventoryBatch.expiry_date)

    res = await db.execute(q)
    batches = res.scalars().all()
    remaining = qty
    consumed: list[tuple[str, str, int]] = []
    for b in batches:
        if remaining <= 0:
            break
        take = min(b.quantity, remaining)
        b.quantity = _non_negative(b.quantity - take)
        remaining -= take
        consumed.append((b.id, b.expiry_date, take))
    if remaining > 0:
        raise ValidationError("Insufficient batch quantity at holder (batches)")
    return consumed


@router.post(
    "/holders/{holder_type}/{holder_id}/usage",
    dependencies=[Depends(require_roles("inventory", "inventory_supervisor", "admin", "platform_admin"))],
)
async def log_holder_usage(
    holder_type: str,
    holder_id: str,
    payload: HolderUsageRequest,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    _validate_holder_type(holder_type)

    # validate item exists for tenant
    inv_res = await db.execute(
        select(InventoryItem).where(
            InventoryItem.id == payload.itemId,
            InventoryItem.tenant_id == current_user.tenant_id,
        )
    )
    inv_item = inv_res.scalar_one_or_none()
    if not inv_item:
        raise NotFoundError("Inventory item")

    # validate incident exists for tenant
    inc_res = await db.execute(
        select(Incident).where(Incident.id == payload.incidentId, Incident.tenant_id == current_user.tenant_id)
    )
    if not inc_res.scalar_one_or_none():
        raise NotFoundError("Incident")

    await _decrement_holder_aggregate(db, holder_type, holder_id, payload.itemId, payload.quantity)
    consumed = await _consume_holder_batches_fefo(
        db,
        current_user.tenant_id,
        holder_type,
        holder_id,
        payload.itemId,
        payload.quantity,
        expiry_date=payload.expiryDate,
    )

    for batch_id, expiry_date, take in consumed:
        db.add(
            InventoryEvent(
                id=str(uuid.uuid4()),
                tenant_id=current_user.tenant_id,
                event_type="usage",
                item_id=payload.itemId,
                quantity=take,
                source_type=holder_type,
                source_id=holder_id,
                destination_type=None,
                destination_id=None,
                batch_id=batch_id,
                expiry_date=expiry_date,
                incident_id=payload.incidentId,
                notes=payload.notes,
                created_by=str(getattr(current_user, "id", "")) or None,
            )
        )

    await db.commit()
    return {"ok": True, "consumed": [{"batchId": b, "expiryDate": e, "quantity": q} for (b, e, q) in consumed]}


@router.post(
    "/holders/{holder_type}/{holder_id}/dispose",
    dependencies=[Depends(require_roles("inventory", "inventory_supervisor", "admin", "platform_admin"))],
)
async def log_holder_disposal(
    holder_type: str,
    holder_id: str,
    payload: HolderDisposeRequest,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    _validate_holder_type(holder_type)

    inv_res = await db.execute(
        select(InventoryItem).where(
            InventoryItem.id == payload.itemId,
            InventoryItem.tenant_id == current_user.tenant_id,
        )
    )
    if not inv_res.scalar_one_or_none():
        raise NotFoundError("Inventory item")

    await _decrement_holder_aggregate(db, holder_type, holder_id, payload.itemId, payload.quantity)
    consumed = await _consume_holder_batches_fefo(
        db,
        current_user.tenant_id,
        holder_type,
        holder_id,
        payload.itemId,
        payload.quantity,
        expiry_date=payload.expiryDate,
    )

    note = payload.notes or ""
    reason = payload.reason or ""
    combined_notes = f"{note} {reason}".strip() if note else reason or None
    for batch_id, expiry_date, take in consumed:
        db.add(
            InventoryEvent(
                id=str(uuid.uuid4()),
                tenant_id=current_user.tenant_id,
                event_type="disposal",
                item_id=payload.itemId,
                quantity=take,
                source_type=holder_type,
                source_id=holder_id,
                destination_type=None,
                destination_id=None,
                batch_id=batch_id,
                expiry_date=expiry_date,
                incident_id=None,
                notes=combined_notes,
                created_by=str(getattr(current_user, "id", "")) or None,
            )
        )

    await db.commit()
    return {"ok": True, "disposed": [{"batchId": b, "expiryDate": e, "quantity": q} for (b, e, q) in consumed]}

@router.get("/batches", response_model=list[BatchOut])
async def get_batches(
    sourceType: str = Query(...),
    itemId: str = Query(...),
    sourceId: str | None = Query(None),
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    _validate_source_type(sourceType)

    # validate item exists for tenant
    inv_res = await db.execute(
        select(InventoryItem).where(InventoryItem.id == itemId, InventoryItem.tenant_id == current_user.tenant_id)
    )
    if not inv_res.scalar_one_or_none():
        raise NotFoundError("Inventory item")

    if sourceType == "warehouse":
        res = await db.execute(
            select(InventoryBatch)
            .where(
                InventoryBatch.tenant_id == current_user.tenant_id,
                InventoryBatch.item_id == itemId,
                InventoryBatch.quantity > 0,
            )
            .order_by(InventoryBatch.expiry_date)
        )
        rows = res.scalars().all()
        return [
            BatchOut(batchId=r.id, itemId=r.item_id, expiryDate=r.expiry_date, quantity=r.quantity)
            for r in rows
        ]

    if not sourceId:
        raise ValidationError("sourceId is required for this sourceType")

    _validate_holder_type(sourceType)
    res = await db.execute(
        select(HolderInventoryBatch)
        .where(
            HolderInventoryBatch.tenant_id == current_user.tenant_id,
            HolderInventoryBatch.holder_type == sourceType,
            HolderInventoryBatch.holder_id == sourceId,
            HolderInventoryBatch.item_id == itemId,
            HolderInventoryBatch.quantity > 0,
        )
        .order_by(HolderInventoryBatch.expiry_date)
    )
    rows = res.scalars().all()
    return [
        BatchOut(batchId=r.id, itemId=r.item_id, expiryDate=r.expiry_date, quantity=r.quantity)
        for r in rows
    ]


@router.post(
    "/transfer",
    response_model=list[BatchOut],
    dependencies=[Depends(require_roles("inventory_supervisor", "admin", "platform_admin"))],
)
async def transfer_inventory_batch(
    payload: TransferRequest,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    if payload.sourceType == "procurement":
        raise ValidationError("Use transfer-requests approval flow for procurement")
    _validate_source_type(payload.sourceType)
    _validate_destination_type(payload.destinationType)
    if payload.sourceType != "warehouse":
        _validate_holder_type(payload.sourceType)
        if not payload.sourceId:
            raise ValidationError("sourceId is required for this sourceType")
    if payload.destinationType != "warehouse":
        _validate_holder_type(payload.destinationType)

    # validate item exists
    inv_res = await db.execute(
        select(InventoryItem).where(
            InventoryItem.id == payload.itemId,
            InventoryItem.tenant_id == current_user.tenant_id,
        )
    )
    inv_item = inv_res.scalar_one_or_none()
    if not inv_item:
        raise NotFoundError("Inventory item")

    # validate destination exists + tenant (best-effort)
    if payload.destinationType == "warehouse":
        # implicit warehouse
        pass
    elif payload.destinationType == "base":
        dest_res = await db.execute(
            select(BaseLocation).where(
                BaseLocation.id == payload.destinationId, BaseLocation.tenant_id == current_user.tenant_id
            )
        )
        if not dest_res.scalar_one_or_none():
            raise NotFoundError("Base")
    elif payload.destinationType == "ambulance":
        dest_res = await db.execute(
            select(Ambulance).where(Ambulance.id == payload.destinationId, Ambulance.tenant_id == current_user.tenant_id)
        )
        if not dest_res.scalar_one_or_none():
            raise NotFoundError("Ambulance")
    elif payload.destinationType == "jump_bag":
        dest_res = await db.execute(
            select(JumpBag).where(JumpBag.id == payload.destinationId, JumpBag.tenant_id == current_user.tenant_id)
        )
        if not dest_res.scalar_one_or_none():
            raise NotFoundError("Jump bag")

    # decrement from source batch
    if payload.sourceType == "warehouse":
        src_res = await db.execute(
            select(InventoryBatch).where(
                InventoryBatch.tenant_id == current_user.tenant_id,
                InventoryBatch.item_id == payload.itemId,
                InventoryBatch.expiry_date == payload.expiryDate,
            )
        )
        src = src_res.scalar_one_or_none()
        if not src:
            raise NotFoundError("Batch")
        if src.quantity < payload.quantity:
            raise ValidationError("Insufficient batch quantity at warehouse")
        src.quantity = _non_negative(src.quantity - payload.quantity)
        src_batch_id = src.id
        src_id = None
    else:
        src_res = await db.execute(
            select(HolderInventoryBatch).where(
                HolderInventoryBatch.tenant_id == current_user.tenant_id,
                HolderInventoryBatch.holder_type == payload.sourceType,
                HolderInventoryBatch.holder_id == payload.sourceId,
                HolderInventoryBatch.item_id == payload.itemId,
                HolderInventoryBatch.expiry_date == payload.expiryDate,
            )
        )
        src = src_res.scalar_one_or_none()
        if not src:
            raise NotFoundError("Batch")
        if src.quantity < payload.quantity:
            raise ValidationError("Insufficient batch quantity at source")
        src.quantity = _non_negative(src.quantity - payload.quantity)
        src_batch_id = src.id
        src_id = payload.sourceId

    # increment destination batch (same expiry date)
    if payload.destinationType == "warehouse":
        wb_res = await db.execute(
            select(InventoryBatch).where(
                InventoryBatch.tenant_id == current_user.tenant_id,
                InventoryBatch.item_id == payload.itemId,
                InventoryBatch.expiry_date == payload.expiryDate,
            )
        )
        wb = wb_res.scalar_one_or_none()
        if not wb:
            wb = InventoryBatch(
                id=str(uuid.uuid4()),
                tenant_id=current_user.tenant_id,
                item_id=payload.itemId,
                expiry_date=payload.expiryDate,
                quantity=0,
            )
            db.add(wb)
        wb.quantity += payload.quantity
        # keep aggregate central stock in sync
        inv_item.current_stock += payload.quantity
    else:
        dest_row_res = await db.execute(
            select(HolderInventoryBatch).where(
                HolderInventoryBatch.tenant_id == current_user.tenant_id,
                HolderInventoryBatch.holder_type == payload.destinationType,
                HolderInventoryBatch.holder_id == payload.destinationId,
                HolderInventoryBatch.item_id == payload.itemId,
                HolderInventoryBatch.expiry_date == payload.expiryDate,
            )
        )
        dest_row = dest_row_res.scalar_one_or_none()
        if not dest_row:
            dest_row = HolderInventoryBatch(
                id=str(uuid.uuid4()),
                tenant_id=current_user.tenant_id,
                holder_type=payload.destinationType,
                holder_id=payload.destinationId,
                item_id=payload.itemId,
                expiry_date=payload.expiryDate,
                quantity=0,
            )
            db.add(dest_row)
        dest_row.quantity += payload.quantity

    # keep aggregate holder quantities in sync (legacy tables)
    async def bump_aggregate(holder_type: str, holder_id: str, delta: int) -> None:
        if holder_type == "base":
            agg_res = await db.execute(select(BaseItem).where(BaseItem.base_id == holder_id, BaseItem.item_id == payload.itemId))
            agg = agg_res.scalar_one_or_none()
            if not agg:
                agg = BaseItem(id=str(uuid.uuid4()), base_id=holder_id, item_id=payload.itemId, quantity=0)
                db.add(agg)
            agg.quantity = max(0, agg.quantity + delta)
        elif holder_type == "ambulance":
            agg_res = await db.execute(
                select(AmbulanceItem).where(AmbulanceItem.ambulance_id == holder_id, AmbulanceItem.item_id == payload.itemId)
            )
            agg = agg_res.scalar_one_or_none()
            if not agg:
                agg = AmbulanceItem(id=str(uuid.uuid4()), ambulance_id=holder_id, item_id=payload.itemId, quantity=0)
                db.add(agg)
            agg.quantity = max(0, agg.quantity + delta)
        elif holder_type == "jump_bag":
            agg_res = await db.execute(
                select(JumpBagItem).where(JumpBagItem.jump_bag_id == holder_id, JumpBagItem.item_id == payload.itemId)
            )
            agg = agg_res.scalar_one_or_none()
            if not agg:
                agg = JumpBagItem(id=str(uuid.uuid4()), jump_bag_id=holder_id, item_id=payload.itemId, quantity=0)
                db.add(agg)
            agg.quantity = max(0, agg.quantity + delta)

    if payload.sourceType != "warehouse" and payload.sourceId:
        await bump_aggregate(payload.sourceType, payload.sourceId, -payload.quantity)
    if payload.destinationType != "warehouse":
        await bump_aggregate(payload.destinationType, payload.destinationId, payload.quantity)

    # log movement (expiry embedded in notes for now)
    note = payload.notes or ""
    expiry_note = f"expiry={payload.expiryDate}"
    combined_notes = f"{note} {expiry_note}".strip() if note else expiry_note
    db.add(
        InventoryMovement(
            id=str(uuid.uuid4()),
            tenant_id=current_user.tenant_id,
            item_id=payload.itemId,
            quantity=payload.quantity,
            source_type=payload.sourceType,
            source_id=src_id,
            destination_type=payload.destinationType,
            destination_id=payload.destinationId,
            notes=combined_notes,
            created_by=str(getattr(current_user, "id", "")) or None,
        )
    )

    db.add(
        InventoryEvent(
            id=str(uuid.uuid4()),
            tenant_id=current_user.tenant_id,
            event_type="transfer",
            item_id=payload.itemId,
            quantity=payload.quantity,
            source_type=payload.sourceType,
            source_id=src_id,
            destination_type=payload.destinationType,
            destination_id=payload.destinationId,
            batch_id=str(src_batch_id) if src_batch_id else None,
            expiry_date=payload.expiryDate,
            notes=payload.notes,
            created_by=str(getattr(current_user, "id", "")) or None,
        )
    )

    await db.commit()

    # Return destination batches for that item
    if payload.destinationType == "warehouse":
        out_res = await db.execute(
            select(InventoryBatch)
            .where(
                InventoryBatch.tenant_id == current_user.tenant_id,
                InventoryBatch.item_id == payload.itemId,
            )
            .order_by(InventoryBatch.expiry_date)
        )
        out_rows = out_res.scalars().all()
        return [BatchOut(batchId=r.id, itemId=r.item_id, expiryDate=r.expiry_date, quantity=r.quantity) for r in out_rows]
    else:
        out_res = await db.execute(
            select(HolderInventoryBatch)
            .where(
                HolderInventoryBatch.tenant_id == current_user.tenant_id,
                HolderInventoryBatch.holder_type == payload.destinationType,
                HolderInventoryBatch.holder_id == payload.destinationId,
                HolderInventoryBatch.item_id == payload.itemId,
            )
            .order_by(HolderInventoryBatch.expiry_date)
        )
        out_rows = out_res.scalars().all()
        return [BatchOut(batchId=r.id, itemId=r.item_id, expiryDate=r.expiry_date, quantity=r.quantity) for r in out_rows]


@router.post(
    "/transfer-requests",
    response_model=TransferRequestOut,
    dependencies=[Depends(require_roles("inventory", "admin", "platform_admin"))],
)
async def submit_transfer_request(
    payload: TransferRequest,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    # Create a pending request; actual stock movement happens on approval.
    _validate_source_type(payload.sourceType)
    _validate_destination_type(payload.destinationType)
    if payload.sourceType != "warehouse" and payload.sourceType != "procurement":
        _validate_holder_type(payload.sourceType)
        if not payload.sourceId:
            raise ValidationError("sourceId is required for this sourceType")
    if payload.destinationType != "warehouse":
        _validate_holder_type(payload.destinationType)

    req = InventoryTransferRequest(
        id=str(uuid.uuid4()),
        tenant_id=current_user.tenant_id,
        item_id=payload.itemId,
        expiry_date=payload.expiryDate,
        quantity=payload.quantity,
        source_type=payload.sourceType,
        source_id=payload.sourceId,
        destination_type=payload.destinationType,
        destination_id=payload.destinationId,
        status="pending",
        requested_by=str(getattr(current_user, "id", "")) or None,
        notes=payload.notes,
    )
    db.add(req)
    await db.commit()
    await db.refresh(req)
    return TransferRequestOut(
        id=req.id,
        itemId=req.item_id,
        expiryDate=req.expiry_date,
        quantity=req.quantity,
        sourceType=req.source_type,
        sourceId=req.source_id,
        destinationType=req.destination_type,
        destinationId=req.destination_id,
        status=req.status,
        requestedAt=req.requested_at.isoformat(),
        requestedBy=req.requested_by,
        decidedAt=req.decided_at.isoformat() if req.decided_at else None,
        approvedBy=req.approved_by,
        notes=req.notes,
    )


@router.get(
    "/transfer-requests",
    response_model=list[TransferRequestOut],
    dependencies=[Depends(require_roles("inventory", "inventory_supervisor", "admin", "platform_admin"))],
)
async def list_transfer_requests(
    status: str = Query("pending"),
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    query = select(InventoryTransferRequest).where(
        InventoryTransferRequest.tenant_id == current_user.tenant_id,
    )
    if status != "all":
        query = query.where(InventoryTransferRequest.status == status)
    res = await db.execute(query.order_by(InventoryTransferRequest.requested_at.desc()))
    rows = res.scalars().all()
    users_res = await db.execute(
        select(User).where(User.tenant_id == current_user.tenant_id)
    )
    user_rows = users_res.scalars().all()
    user_name_by_id = {str(u.id): u.name for u in user_rows}

    return [
        TransferRequestOut(
            id=r.id,
            itemId=r.item_id,
            expiryDate=r.expiry_date,
            quantity=r.quantity,
            sourceType=r.source_type,
            sourceId=r.source_id,
            destinationType=r.destination_type,
            destinationId=r.destination_id,
            status=r.status,
            requestedAt=r.requested_at.isoformat(),
            requestedBy=user_name_by_id.get(r.requested_by or "", r.requested_by),
            decidedAt=r.decided_at.isoformat() if r.decided_at else None,
            approvedBy=r.approved_by,
            notes=r.notes,
        )
        for r in rows
    ]


@router.post(
    "/transfer-requests/{request_id}/approve",
    response_model=list[BatchOut],
    dependencies=[Depends(require_roles("inventory_supervisor", "admin", "platform_admin"))],
)
async def approve_transfer_request(
    request_id: str,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(InventoryTransferRequest).where(
            InventoryTransferRequest.id == request_id,
            InventoryTransferRequest.tenant_id == current_user.tenant_id,
        )
    )
    req = res.scalar_one_or_none()
    if not req:
        raise NotFoundError("Transfer request")
    if req.status != "pending":
        raise ValidationError("Transfer request is not pending")

    # Apply transfer / procurement
    if req.source_type == "procurement" and req.destination_type == "warehouse":
        # increment warehouse batch + aggregate central stock
        inv_res = await db.execute(
            select(InventoryItem).where(
                InventoryItem.id == req.item_id,
                InventoryItem.tenant_id == current_user.tenant_id,
            )
        )
        inv_item = inv_res.scalar_one_or_none()
        if not inv_item:
            raise NotFoundError("Inventory item")

        wb_res = await db.execute(
            select(InventoryBatch).where(
                InventoryBatch.tenant_id == current_user.tenant_id,
                InventoryBatch.item_id == req.item_id,
                InventoryBatch.expiry_date == req.expiry_date,
            )
        )
        wb = wb_res.scalar_one_or_none()
        if not wb:
            wb = InventoryBatch(
                id=str(uuid.uuid4()),
                tenant_id=current_user.tenant_id,
                item_id=req.item_id,
                expiry_date=req.expiry_date,
                quantity=0,
            )
            db.add(wb)
        wb.quantity += req.quantity
        inv_item.current_stock += req.quantity

        # log movement
        db.add(
            InventoryMovement(
                id=str(uuid.uuid4()),
                tenant_id=current_user.tenant_id,
                item_id=req.item_id,
                quantity=req.quantity,
                source_type="procurement",
                source_id=None,
                destination_type="warehouse",
                destination_id="warehouse",
                notes=req.notes or "Procurement",
                created_by=str(getattr(current_user, "id", "")) or None,
            )
        )
        db.add(
            InventoryEvent(
                id=str(uuid.uuid4()),
                tenant_id=current_user.tenant_id,
                event_type="procurement",
                item_id=req.item_id,
                quantity=req.quantity,
                source_type="procurement",
                source_id=None,
                destination_type="warehouse",
                destination_id="warehouse",
                batch_id=str(getattr(wb, "id", "")) or None,
                expiry_date=req.expiry_date,
                notes=req.notes or "Procurement",
                created_by=str(getattr(current_user, "id", "")) or None,
            )
        )

        # mark approved
        req.status = "approved"
        req.approved_by = str(getattr(current_user, "id", "")) or None
        from datetime import datetime, timezone
        req.decided_at = datetime.now(timezone.utc)
        await db.commit()

        out_res = await db.execute(
            select(InventoryBatch)
            .where(
                InventoryBatch.tenant_id == current_user.tenant_id,
                InventoryBatch.item_id == req.item_id,
            )
            .order_by(InventoryBatch.expiry_date)
        )
        out_rows = out_res.scalars().all()
        return [BatchOut(batchId=r.id, itemId=r.item_id, expiryDate=r.expiry_date, quantity=r.quantity) for r in out_rows]
    else:
        batches = await transfer_inventory_batch(
            TransferRequest(
                itemId=req.item_id,
                expiryDate=req.expiry_date,
                quantity=req.quantity,
                sourceType=req.source_type,
                sourceId=req.source_id,
                destinationType=req.destination_type,
                destinationId=req.destination_id,
                notes=req.notes,
            ),
            current_user=current_user,
            db=db,
        )

    req.status = "approved"
    req.approved_by = str(getattr(current_user, "id", "")) or None
    from datetime import datetime, timezone
    req.decided_at = datetime.now(timezone.utc)
    await db.commit()
    return batches


@router.post(
    "/transfer-requests/{request_id}/reject",
    response_model=TransferRequestOut,
    dependencies=[Depends(require_roles("inventory_supervisor", "admin", "platform_admin"))],
)
async def reject_transfer_request(
    request_id: str,
    current_user=RequireAny,
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(InventoryTransferRequest).where(
            InventoryTransferRequest.id == request_id,
            InventoryTransferRequest.tenant_id == current_user.tenant_id,
        )
    )
    req = res.scalar_one_or_none()
    if not req:
        raise NotFoundError("Transfer request")
    if req.status != "pending":
        raise ValidationError("Transfer request is not pending")

    req.status = "rejected"
    req.approved_by = str(getattr(current_user, "id", "")) or None
    from datetime import datetime, timezone
    req.decided_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(req)
    return TransferRequestOut(
        id=req.id,
        itemId=req.item_id,
        expiryDate=req.expiry_date,
        quantity=req.quantity,
        sourceType=req.source_type,
        sourceId=req.source_id,
        destinationType=req.destination_type,
        destinationId=req.destination_id,
        status=req.status,
        requestedAt=req.requested_at.isoformat(),
        requestedBy=req.requested_by,
        decidedAt=req.decided_at.isoformat() if req.decided_at else None,
        approvedBy=req.approved_by,
        notes=req.notes,
    )

