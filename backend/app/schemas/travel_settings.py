from pydantic import BaseModel


class TravelSettingsBase(BaseModel):
    max_options_per_request: int = 3
    allow_agent_ticket_issue: bool = True
    allow_travel_dept_ticket_issue: bool = True
    voucher_warning_threshold: int = 10


class TravelSettingsRead(TravelSettingsBase):
    id: int

    class Config:
        from_attributes = True


class TravelSettingsUpdate(TravelSettingsBase):
    pass
