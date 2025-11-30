from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class FlightOptionBase(BaseModel):
    # Onward leg fields
    onward_airline: str
    onward_flight_number: str
    onward_departure_time: str  # Time of day only, e.g. "09:30"

    # Return leg fields
    return_airline: str
    return_flight_number: str
    return_departure_time: str  # Time of day only, e.g. "18:45"


class FlightOptionCreate(FlightOptionBase):
    request_id: int


class FlightOptionUpdate(BaseModel):
    onward_airline: Optional[str] = None
    onward_flight_number: Optional[str] = None
    onward_departure_time: Optional[str] = None
    return_airline: Optional[str] = None
    return_flight_number: Optional[str] = None
    return_departure_time: Optional[str] = None
    is_selected: Optional[bool] = None


class FlightOption(FlightOptionBase):
    id: int
    request_id: int
    is_selected: bool
    created_at: datetime

    class Config:
        from_attributes = True
