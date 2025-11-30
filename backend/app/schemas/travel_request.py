from pydantic import BaseModel, model_validator, field_validator
from datetime import date, datetime, timedelta
from typing import Optional, List
from app.models.travel_request import RequestStatus


class RequestActivityBase(BaseModel):
    action: str
    from_status: Optional[str] = None
    to_status: Optional[str] = None
    actor: Optional[str] = None
    message: Optional[str] = None
    created_at: datetime


class RequestActivity(RequestActivityBase):
    id: int

    class Config:
        from_attributes = True


class TravelRequestCreate(BaseModel):
    employee_id: int
    employee_name: str
    department: str
    from_city: str
    to_city: str
    departure_date: date
    return_date: Optional[date] = None
    preferred_onward_time_window: Optional[str] = None
    preferred_return_time_window: Optional[str] = None
    remarks: Optional[str] = None

    @field_validator('departure_date')
    @classmethod
    def validate_departure_date(cls, v: date) -> date:
        """Validate departure date is not in the past and not more than 6 months ahead"""
        today = date.today()
        max_date = today + timedelta(days=180)  # 6 months (~180 days)

        if v < today:
            raise ValueError("Departure date cannot be in the past")

        if v > max_date:
            raise ValueError("Departure date cannot be more than 6 months from today")

        return v

    @field_validator('return_date')
    @classmethod
    def validate_return_date(cls, v: Optional[date]) -> Optional[date]:
        """Validate return date is not in the past and not more than 6 months ahead"""
        if v is None:
            return v

        today = date.today()
        max_date = today + timedelta(days=180)  # 6 months (~180 days)

        if v < today:
            raise ValueError("Return date cannot be in the past")

        if v > max_date:
            raise ValueError("Return date cannot be more than 6 months from today")

        return v

    @model_validator(mode="after")
    def validate_dates_and_cities(self):
        """Validate that cities are different and return date is after departure date"""
        if self.from_city and self.to_city and self.from_city == self.to_city:
            raise ValueError("from_city and to_city cannot be the same")

        if self.departure_date and self.return_date and self.return_date < self.departure_date:
            raise ValueError("return_date cannot be before departure_date")

        return self


class TravelRequestBase(BaseModel):
    from_city: str
    to_city: str
    departure_date: date
    return_date: Optional[date] = None
    preferred_onward_time_window: Optional[str] = None
    preferred_return_time_window: Optional[str] = None
    remarks: Optional[str] = None


class TravelRequestUpdate(BaseModel):
    from_city: Optional[str] = None
    to_city: Optional[str] = None
    departure_date: Optional[date] = None
    return_date: Optional[date] = None
    preferred_onward_time_window: Optional[str] = None
    preferred_return_time_window: Optional[str] = None
    status: Optional[RequestStatus] = None
    remarks: Optional[str] = None


class TravelRequest(TravelRequestBase):
    id: int
    employee_id: int
    employee_name: str
    department: str
    status: RequestStatus
    agent_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    activities: List[RequestActivity] = []

    class Config:
        from_attributes = True


# Rebuild model to resolve forward references
TravelRequest.model_rebuild()
