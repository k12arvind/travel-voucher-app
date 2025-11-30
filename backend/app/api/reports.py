from datetime import date
from typing import List, Optional
import logging

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.ticket import Ticket
from app.models.travel_request import TravelRequest
from app.models.voucher_batch import VoucherBatch
from app.models.user_account import UserAccount, UserRole
from app.schemas.reports import TicketReportRow
from app.core.security import require_any_role

logger = logging.getLogger(__name__)
router = APIRouter()

require_travel_or_finance = require_any_role(UserRole.TRAVEL_DEPT, UserRole.FINANCE_ADMIN)


@router.get("/reports/tickets", response_model=List[TicketReportRow])
def get_ticket_report(
    start_date: Optional[date] = Query(None, description="Filter by departure date >= start_date"),
    end_date: Optional[date] = Query(None, description="Filter by departure date <= end_date"),
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_travel_or_finance),
):
    """
    Get a report of all issued tickets with optional date range filtering.

    Returns one row per issued ticket, including request details, employee info,
    route, PNR, and voucher batch information.

    Only accessible by TRAVEL_DEPT and FINANCE_ADMIN roles.
    """
    logger.info(
        f"Ticket report requested by {current_user.email} (role={current_user.role.value}) "
        f"with date range: {start_date} to {end_date}"
    )

    # Build query joining Ticket, TravelRequest, and VoucherBatch
    q = (
        db.query(Ticket, TravelRequest, VoucherBatch)
        .join(TravelRequest, Ticket.request_id == TravelRequest.id)
        .outerjoin(VoucherBatch, Ticket.voucher_batch_id == VoucherBatch.id)
    )

    # Apply date filters if provided
    if start_date:
        q = q.filter(TravelRequest.departure_date >= start_date)
    if end_date:
        q = q.filter(TravelRequest.departure_date <= end_date)

    # Order by departure date descending (most recent first)
    q = q.order_by(TravelRequest.departure_date.desc())

    # Execute query and build result rows
    rows: List[TicketReportRow] = []
    for ticket, req, batch in q.all():
        rows.append(
            TicketReportRow(
                request_id=req.id,
                employee_name=req.employee_name,
                department=req.department,
                from_city=req.from_city,
                to_city=req.to_city,
                departure_date=req.departure_date,
                return_date=req.return_date,
                pnr=ticket.pnr,
                voucher_batch_name=batch.batch_name if batch else None,
                notes=ticket.notes,
                ticket_created_at=ticket.created_at,
            )
        )

    logger.info(f"Returning {len(rows)} ticket records")
    return rows
