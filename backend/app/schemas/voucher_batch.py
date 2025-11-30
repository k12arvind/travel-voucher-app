from pydantic import BaseModel, computed_field, model_validator
from datetime import date
from typing import Optional


class VoucherBatchBase(BaseModel):
    name: str
    vendor_name: str
    total_vouchers: int
    purchase_date: Optional[date] = None
    expiry_date: date
    notes: Optional[str] = None


class VoucherBatchCreate(VoucherBatchBase):
    @model_validator(mode="after")
    def validate_voucher_batch(self):
        """Validate total vouchers is positive and expiry date is after purchase date"""
        if self.total_vouchers <= 0:
            raise ValueError("total_vouchers must be greater than 0")

        # Auto-fill purchase_date if not provided
        if self.purchase_date is None:
            self.purchase_date = date.today()

        if self.expiry_date <= self.purchase_date:
            raise ValueError("expiry_date must be after purchase_date")

        return self


class VoucherBatchUpdate(BaseModel):
    name: Optional[str] = None
    vendor_name: Optional[str] = None
    total_vouchers: Optional[int] = None
    purchase_date: Optional[date] = None
    expiry_date: Optional[date] = None
    notes: Optional[str] = None


class VoucherBatch(VoucherBatchBase):
    id: int
    used_vouchers: int

    @computed_field
    @property
    def remaining_vouchers(self) -> int:
        return self.total_vouchers - self.used_vouchers

    class Config:
        from_attributes = True
