from sqlalchemy import Column, Integer, String, Date
from sqlalchemy.orm import relationship
from app.db.base import Base


class VoucherBatch(Base):
    __tablename__ = "voucher_batches"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    vendor_name = Column(String, nullable=False)
    total_vouchers = Column(Integer, nullable=False)
    used_vouchers = Column(Integer, default=0)
    purchase_date = Column(Date, nullable=False)
    expiry_date = Column(Date, nullable=False)
    notes = Column(String)

    tickets = relationship("Ticket", back_populates="voucher_batch")
