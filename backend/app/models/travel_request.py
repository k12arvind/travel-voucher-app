from sqlalchemy import Column, Integer, String, Date, DateTime, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from app.db.base import Base


class RequestStatus(str, enum.Enum):
    NEW = "NEW"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    ASSIGNED_TO_AGENT = "ASSIGNED_TO_AGENT"
    OPTIONS_SUBMITTED = "OPTIONS_SUBMITTED"
    OPTION_SELECTED = "OPTION_SELECTED"
    TICKET_ISSUED = "TICKET_ISSUED"
    CANCELLED = "CANCELLED"
    CANCELLED_REQUEST = "CANCELLED_REQUEST"
    CANCELLED_TICKET = "CANCELLED_TICKET"


class TravelRequest(Base):
    __tablename__ = "travel_requests"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    employee_name = Column(String, nullable=False)
    department = Column(String, nullable=False)
    from_city = Column(String, nullable=False)
    to_city = Column(String, nullable=False)
    departure_date = Column(Date, nullable=False)
    return_date = Column(Date, nullable=True)
    preferred_onward_time_window = Column(String, nullable=True)
    preferred_return_time_window = Column(String, nullable=True)
    status = Column(SQLEnum(RequestStatus), default=RequestStatus.NEW, nullable=False)
    agent_id = Column(Integer, ForeignKey("user_accounts.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    remarks = Column(String)

    employee = relationship("Employee", back_populates="travel_requests")
    agent = relationship("UserAccount", foreign_keys=[agent_id])
    flight_options = relationship("FlightOption", back_populates="travel_request", cascade="all, delete-orphan")
    ticket = relationship("Ticket", back_populates="travel_request", uselist=False, cascade="all, delete-orphan")
    activities = relationship("RequestActivity", back_populates="request", cascade="all, delete-orphan", order_by="RequestActivity.created_at")
