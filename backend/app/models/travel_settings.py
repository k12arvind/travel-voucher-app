from sqlalchemy import Column, Integer, Boolean
from app.db.base import Base


class TravelSettings(Base):
    __tablename__ = "travel_settings"

    id = Column(Integer, primary_key=True, index=True)  # expect id=1 singleton

    max_options_per_request = Column(Integer, nullable=False, default=3)

    # Who can issue tickets
    allow_agent_ticket_issue = Column(Boolean, nullable=False, default=True)
    allow_travel_dept_ticket_issue = Column(Boolean, nullable=False, default=True)

    # When remaining vouchers < this, show warnings in UI
    voucher_warning_threshold = Column(Integer, nullable=False, default=10)
