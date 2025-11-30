from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class VoucherBase(BaseModel):
    title: str
    description: Optional[str] = None
    amount: float


class VoucherCreate(VoucherBase):
    pass


class VoucherUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    status: Optional[str] = None


class Voucher(VoucherBase):
    id: int
    status: str
    created_at: datetime
    updated_at: datetime
    employee_id: int

    class Config:
        from_attributes = True
