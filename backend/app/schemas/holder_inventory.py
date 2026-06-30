from pydantic import BaseModel, Field


class HolderItemOut(BaseModel):
    itemId: str
    quantity: int
    lastUpdated: str


class AdjustHolderItemRequest(BaseModel):
    itemId: str
    quantity: int = Field(..., ge=1)
    action: str  # 'add' | 'remove'


class BatchOut(BaseModel):
    batchId: str
    itemId: str
    expiryDate: str
    quantity: int


class TransferRequest(BaseModel):
    itemId: str
    expiryDate: str
    quantity: int = Field(..., ge=1)
    sourceType: str  # warehouse|base|ambulance|jump_bag
    sourceId: str | None = None
    destinationType: str  # base|ambulance|jump_bag
    destinationId: str
    notes: str | None = None


class TransferRequestOut(BaseModel):
    id: str
    itemId: str
    expiryDate: str
    quantity: int
    sourceType: str
    sourceId: str | None
    destinationType: str
    destinationId: str
    status: str
    requestedAt: str
    requestedBy: str | None
    decidedAt: str | None = None
    approvedBy: str | None = None
    notes: str | None = None


class HolderUsageRequest(BaseModel):
    itemId: str
    quantity: int = Field(..., ge=1)
    incidentId: str
    expiryDate: str | None = None
    notes: str | None = None


class HolderDisposeRequest(BaseModel):
    itemId: str
    quantity: int = Field(..., ge=1)
    expiryDate: str | None = None
    reason: str | None = None
    notes: str | None = None

