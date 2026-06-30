from pydantic import BaseModel


class BaseLocationOut(BaseModel):
    id: str
    name: str
    code: str
    city: str
    region: str
    status: str

    @classmethod
    def from_orm_base(cls, b) -> "BaseLocationOut":
        return cls(id=b.id, name=b.name, code=b.code, city=b.city, region=b.region, status=b.status)


class BaseItemOut(BaseModel):
    itemId: str
    quantity: int
    lastUpdated: str

