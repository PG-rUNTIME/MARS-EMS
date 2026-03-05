import uuid
from typing import Optional

from pydantic import BaseModel


class UserOut(BaseModel):
    id: str  # UUID as string — matches frontend User.id
    name: str
    email: str
    role: str
    tenantId: Optional[str] = None
    tenantName: Optional[str] = None

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm_user(cls, user) -> "UserOut":
        return cls(
            id=str(user.id),
            name=user.name,
            email=user.email,
            role=user.role,
            tenantId=user.tenant_id,
            tenantName=user.tenant_name,
        )


class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    user: UserOut
    token: str
