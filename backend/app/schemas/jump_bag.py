from pydantic import BaseModel, Field


class JumpBagOut(BaseModel):
    id: str
    name: str
    base: str
    status: str

    @classmethod
    def from_orm_bag(cls, bag) -> "JumpBagOut":
        return cls(id=bag.id, name=bag.name, base=bag.base, status=bag.status)


class JumpBagCreate(BaseModel):
    name: str
    base: str = "Harare Central"
    status: str = Field(default="ready")


class JumpBagItemOut(BaseModel):
    itemId: str
    quantity: int
    lastUpdated: str


class InventoryDispatchLine(BaseModel):
    itemId: str
    quantity: int = Field(gt=0)


class InventoryDispatchRequest(BaseModel):
    destinationType: str  # jump_bag (for now)
    destinationId: str
    items: list[InventoryDispatchLine]
    notes: str | None = None

