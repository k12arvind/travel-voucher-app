from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel


class TicketReportRow(BaseModel):
    request_id: int
    employee_name: str
    department: Optional[str] = None
    from_city: str
    to_city: str
    departure_date: date
    return_date: Optional[date] = None
    pnr: str
    voucher_batch_name: Optional[str] = None
    notes: Optional[str] = None
    ticket_created_at: datetime

    class Config:
        from_attributes = True
