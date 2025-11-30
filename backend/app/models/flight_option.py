from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.base import Base


class FlightOption(Base):
    __tablename__ = "flight_options"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("travel_requests.id"), nullable=False)

    # Onward leg fields
    onward_airline = Column(String, nullable=False)
    onward_flight_number = Column(String, nullable=False)
    onward_departure_time = Column(String, nullable=False)  # Time of day only, e.g. "09:30"

    # Return leg fields
    return_airline = Column(String, nullable=False)
    return_flight_number = Column(String, nullable=False)
    return_departure_time = Column(String, nullable=False)  # Time of day only, e.g. "18:45"

    is_selected = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    travel_request = relationship("TravelRequest", back_populates="flight_options")
    ticket = relationship("Ticket", back_populates="selected_option", uselist=False)
