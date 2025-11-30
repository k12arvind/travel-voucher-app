from pydantic import BaseModel, model_validator
from datetime import datetime
from typing import Optional


class TicketBase(BaseModel):
    pnr: str
    ticket_number: str
    final_fare_amount: float
    notes: Optional[str] = None
    ticket_pdf_path: Optional[str] = None


class TicketCreate(TicketBase):
    request_id: int
    selected_option_id: int
    voucher_batch_id: int

    @model_validator(mode="after")
    def validate_ticket_details(self):
        """Validate fare amount is positive"""
        if self.final_fare_amount <= 0:
            raise ValueError("final_fare_amount must be greater than 0")

        return self


class TicketUpdate(BaseModel):
    pnr: Optional[str] = None
    ticket_number: Optional[str] = None
    final_fare_amount: Optional[float] = None
    notes: Optional[str] = None


class Ticket(BaseModel):
    id: int
    request_id: int
    selected_option_id: int
    voucher_batch_id: int
    pnr: str
    ticket_number: str
    final_fare_amount: float
    issued_at: datetime
    notes: Optional[str] = None
    ticket_pdf_path: Optional[str] = None

    class Config:
        from_attributes = True
