from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, asc, func
from typing import List, Optional
from datetime import datetime, date
from pydantic import BaseModel
import logging
from app.db.base import get_db
from app.models.voucher_batch import VoucherBatch
from app.models.ticket import Ticket
from app.models.user_account import UserAccount, UserRole
from app.schemas.voucher_batch import VoucherBatch as VoucherBatchSchema, VoucherBatchCreate, VoucherBatchUpdate
from app.schemas.pagination import PaginatedResponse
from app.core.security import require_any_role

logger = logging.getLogger(__name__)
router = APIRouter()


class VoucherSummary(BaseModel):
    total_vouchers: int
    used_vouchers: int
    remaining_vouchers: int


class VoucherBatchUsageReport(BaseModel):
    batch_id: int
    batch_name: str
    vendor_name: str
    total_vouchers: int
    used_vouchers: int
    remaining_vouchers: int
    purchase_date: date
    expiry_date: date
    first_usage_date: Optional[datetime]
    last_usage_date: Optional[datetime]
    notes: Optional[str]


@router.get("/", response_model=PaginatedResponse[VoucherBatchSchema])
def get_voucher_batches(
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    order_by: Optional[str] = Query("id", description="Field to order by"),
    order_dir: Optional[str] = Query("desc", description="Order direction: asc or desc"),
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_any_role(UserRole.TRAVEL_DEPT, UserRole.TRAVEL_AGENT, UserRole.FINANCE_ADMIN))
):
    """
    Get all voucher batches (paginated).

    - Travel Dept uses this to manage batches
    - Agents use this read-only to select a batch when issuing tickets
    - Finance Admin uses this to view and manage voucher batches
    """
    logger.info("Voucher batches requested by %s (role=%s)", current_user.email, current_user.role.value)

    query = db.query(VoucherBatch)

    # Get total count
    total = query.count()

    # Apply ordering
    if hasattr(VoucherBatch, order_by):
        column = getattr(VoucherBatch, order_by)
        if order_dir == "asc":
            query = query.order_by(asc(column))
        else:
            query = query.order_by(desc(column))

    # Apply pagination
    batches = query.offset(offset).limit(limit).all()

    return PaginatedResponse(
        items=batches,
        total=total,
        limit=limit,
        offset=offset
    )


@router.get("/summary", response_model=VoucherSummary)
def get_voucher_summary(
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_any_role(UserRole.TRAVEL_DEPT, UserRole.TRAVEL_AGENT, UserRole.FINANCE_ADMIN))
):
    """
    Get global voucher summary across all batches.

    Returns total, used, and remaining voucher counts summed across all voucher batches.
    Accessible to Travel Dept, Agents, and Finance Admin.
    """
    logger.info("Voucher summary requested by %s (role=%s)", current_user.email, current_user.role.value)

    # Sum all totals and used vouchers across all batches
    result = db.query(
        func.coalesce(func.sum(VoucherBatch.total_vouchers), 0).label('total'),
        func.coalesce(func.sum(VoucherBatch.used_vouchers), 0).label('used')
    ).first()

    total = int(result.total)
    used = int(result.used)
    remaining = total - used

    return VoucherSummary(
        total_vouchers=total,
        used_vouchers=used,
        remaining_vouchers=remaining
    )


@router.get("/usage-report", response_model=List[VoucherBatchUsageReport])
def get_voucher_usage_report(
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_any_role(UserRole.TRAVEL_DEPT, UserRole.FINANCE_ADMIN))
):
    """
    Get detailed voucher usage report for all batches.

    Returns per-batch statistics including:
    - Batch details (name, vendor, dates)
    - Total/used/remaining vouchers
    - First and last usage dates

    Accessible to Travel Dept and Finance Admin roles.
    """
    logger.info("Voucher usage report requested by %s (role=%s)", current_user.email, current_user.role.value)

    # Get all batches
    batches = db.query(VoucherBatch).order_by(desc(VoucherBatch.id)).all()

    report = []
    for batch in batches:
        # Get first and last usage dates from tickets
        usage_dates = db.query(
            func.min(Ticket.issued_at).label('first_usage'),
            func.max(Ticket.issued_at).label('last_usage')
        ).filter(Ticket.voucher_batch_id == batch.id).first()

        report.append(VoucherBatchUsageReport(
            batch_id=batch.id,
            batch_name=batch.name,
            vendor_name=batch.vendor_name,
            total_vouchers=batch.total_vouchers,
            used_vouchers=batch.used_vouchers,
            remaining_vouchers=batch.total_vouchers - batch.used_vouchers,
            purchase_date=batch.purchase_date,
            expiry_date=batch.expiry_date,
            first_usage_date=usage_dates.first_usage if usage_dates else None,
            last_usage_date=usage_dates.last_usage if usage_dates else None,
            notes=batch.notes
        ))

    return report


@router.get("/{batch_id}", response_model=VoucherBatchSchema)
def get_voucher_batch(
    batch_id: int,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_any_role(UserRole.TRAVEL_DEPT, UserRole.TRAVEL_AGENT, UserRole.FINANCE_ADMIN))
):
    """Get a specific voucher batch by ID (accessible to Travel Dept, Agents, and Finance Admin)"""
    logger.info("Voucher batch #%d requested by %s (role=%s)", batch_id, current_user.email, current_user.role.value)

    batch = db.query(VoucherBatch).filter(VoucherBatch.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Voucher batch not found")
    return batch


@router.post("/", response_model=VoucherBatchSchema)
def create_voucher_batch(
    batch: VoucherBatchCreate,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_any_role(UserRole.TRAVEL_DEPT, UserRole.FINANCE_ADMIN))
):
    """Create a new voucher batch (accessible to Travel Dept and Finance Admin)"""
    logger.info("Voucher batch creation requested by %s (role=%s)", current_user.email, current_user.role.value)

    db_batch = VoucherBatch(**batch.model_dump())
    db.add(db_batch)
    db.commit()
    db.refresh(db_batch)

    logger.info("Voucher batch #%d created: %s (%d vouchers)", db_batch.id, db_batch.name, db_batch.total_vouchers)
    return db_batch


@router.put("/{batch_id}", response_model=VoucherBatchSchema)
def update_voucher_batch(
    batch_id: int,
    batch: VoucherBatchUpdate,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_any_role(UserRole.TRAVEL_DEPT, UserRole.FINANCE_ADMIN))
):
    """Update a voucher batch (accessible to Travel Dept and Finance Admin)"""
    logger.info("Voucher batch #%d update requested by %s (role=%s)", batch_id, current_user.email, current_user.role.value)

    db_batch = db.query(VoucherBatch).filter(VoucherBatch.id == batch_id).first()
    if not db_batch:
        raise HTTPException(status_code=404, detail="Voucher batch not found")

    for key, value in batch.model_dump(exclude_unset=True).items():
        setattr(db_batch, key, value)

    db.commit()
    db.refresh(db_batch)

    logger.info("Voucher batch #%d updated successfully", batch_id)
    return db_batch


@router.post("/{batch_id}/top-up", response_model=VoucherBatchSchema)
def top_up_voucher_batch(
    batch_id: int,
    additional_vouchers: int = Query(..., ge=1, description="Number of vouchers to add"),
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_any_role(UserRole.TRAVEL_DEPT, UserRole.FINANCE_ADMIN))
):
    """
    Top up a voucher batch by adding additional vouchers.

    Increases the total_vouchers count for the specified batch.
    Accessible to Travel Dept and Finance Admin roles.
    """
    logger.info(
        "Voucher batch #%d top-up requested by %s (role=%s): adding %d vouchers",
        batch_id, current_user.email, current_user.role.value, additional_vouchers
    )

    db_batch = db.query(VoucherBatch).filter(VoucherBatch.id == batch_id).first()
    if not db_batch:
        raise HTTPException(status_code=404, detail="Voucher batch not found")

    # Increase total vouchers
    db_batch.total_vouchers += additional_vouchers

    db.commit()
    db.refresh(db_batch)

    logger.info(
        "Voucher batch #%d topped up: new total = %d vouchers",
        batch_id, db_batch.total_vouchers
    )

    return db_batch


@router.delete("/{batch_id}")
def delete_voucher_batch(
    batch_id: int,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_any_role(UserRole.TRAVEL_DEPT, UserRole.FINANCE_ADMIN))
):
    """Delete a voucher batch (accessible to Travel Dept and Finance Admin)"""
    logger.info("Voucher batch #%d deletion requested by %s (role=%s)", batch_id, current_user.email, current_user.role.value)

    db_batch = db.query(VoucherBatch).filter(VoucherBatch.id == batch_id).first()
    if not db_batch:
        raise HTTPException(status_code=404, detail="Voucher batch not found")

    batch_name = db_batch.name
    db.delete(db_batch)
    db.commit()

    logger.info("Voucher batch #%d (%s) deleted successfully", batch_id, batch_name)
    return {"message": "Voucher batch deleted successfully"}
