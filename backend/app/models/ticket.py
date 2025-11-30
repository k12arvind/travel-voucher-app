from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.base import Base


class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("travel_requests.id"), nullable=False, unique=True)
    selected_option_id = Column(Integer, ForeignKey("flight_options.id"), nullable=False)
    voucher_batch_id = Column(Integer, ForeignKey("voucher_batches.id"), nullable=False)
    pnr = Column(String, nullable=False)
    ticket_number = Column(String, nullable=False)
    final_fare_amount = Column(Float, nullable=False)
    issued_at = Column(DateTime, default=datetime.utcnow)
    notes = Column(String)
    ticket_pdf_path = Column(String, nullable=True)  # Path or URL to ticket PDF

    travel_request = relationship("TravelRequest", back_populates="ticket")
    selected_option = relationship("FlightOption", back_populates="ticket")
    voucher_batch = relationship("VoucherBatch", back_populates="tickets")
