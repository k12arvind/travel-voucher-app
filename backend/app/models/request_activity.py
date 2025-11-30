from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.base import Base


class RequestActivity(Base):
    __tablename__ = "request_activities"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("travel_requests.id"), index=True, nullable=False)
    action = Column(String, nullable=False)  # e.g. "STATUS_CHANGED", "REQUEST_CREATED"
    from_status = Column(String, nullable=True)
    to_status = Column(String, nullable=True)
    actor = Column(String, nullable=True)  # e.g. user email or name
    message = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    request = relationship("TravelRequest", back_populates="activities")
