from pydantic import BaseModel, Field


class InventoryItemOut(BaseModel):
    id: str
    name: str
    sku: str
    category: str
    currentStock: int
    minStock: int
    maxStock: int
    unit: str
    expiryDate: str | None = None
    location: str
    supplier: str
    cost: float
    lastUpdated: str

    @classmethod
    def from_orm_item(cls, item) -> "InventoryItemOut":
        last_upd = item.last_updated or item.updated_at
        return cls(
            id=str(item.id),
            name=item.name,
            sku=item.sku or str(item.id),
            category=item.category or "General",
            currentStock=max(0, item.current_stock or 0),
            minStock=item.min_stock or 0,
            maxStock=item.max_stock or 0,
            unit=item.unit or "unit",
            expiryDate=item.expiry_date,
            location=item.location or "",
            supplier=item.supplier or "",
            cost=item.cost or 0.0,
            lastUpdated=last_upd.isoformat() if hasattr(last_upd, "isoformat") else str(last_upd),
        )


class InventoryItemCreate(BaseModel):
    name: str
    sku: str
    category: str
    currentStock: int = Field(ge=0)
    minStock: int = Field(ge=0)
    maxStock: int = Field(gt=0)
    unit: str
    expiryDate: str | None = None
    location: str
    supplier: str
    cost: float = Field(ge=0)


class InventoryRestockRequest(BaseModel):
    quantity: int = Field(gt=0)

