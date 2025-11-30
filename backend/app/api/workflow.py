from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, asc
from typing import List, Optional
from pydantic import BaseModel
import logging
from app.db.base import get_db
from app.models.travel_request import TravelRequest, RequestStatus
from app.models.flight_option import FlightOption
from app.models.ticket import Ticket
from app.models.voucher_batch import VoucherBatch
from app.models.user_account import UserAccount, UserRole
from app.models.request_activity import RequestActivity
from app.schemas.travel_request import TravelRequestCreate, TravelRequest as TravelRequestSchema
from app.schemas.flight_option import FlightOptionCreate, FlightOption as FlightOptionSchema
from app.schemas.ticket import TicketCreate, Ticket as TicketSchema
from app.schemas.pagination import PaginatedResponse
from app.schemas.notification import NotificationCreate
from app.core.security import get_current_user, require_any_role, require_travel_dept, require_travel_agent
from app.crud import crud_notification

# Rebuild schemas to resolve forward references
FlightOptionSchema.model_rebuild()
TravelRequestSchema.model_rebuild()

logger = logging.getLogger(__name__)
router = APIRouter()


def get_single_agent(db: Session) -> UserAccount:
    """
    Get the single travel agent for assignment.
    The system is designed to have exactly one travel agent who handles all requests.
    """
    agents = db.query(UserAccount).filter(
        UserAccount.role == UserRole.TRAVEL_AGENT,
        UserAccount.is_active == True
    ).order_by(UserAccount.id.asc()).all()

    if not agents:
        raise HTTPException(
            status_code=500,
            detail="No active agent user found. Please seed at least one agent."
        )

    if len(agents) > 1:
        logger.warning(
            "Multiple agents found (%d). Using the first one (id=%s, email=%s).",
            len(agents), agents[0].id, agents[0].email
        )

    return agents[0]


def get_travel_dept_users(db: Session) -> List[UserAccount]:
    """Get all active travel department users for notifications."""
    return db.query(UserAccount).filter(
        UserAccount.role == UserRole.TRAVEL_DEPT,
        UserAccount.is_active == True
    ).all()


class SubmitFlightOptionsRequest(BaseModel):
    request_id: int
    options: List[FlightOptionCreate]


class SelectOptionRequest(BaseModel):
    option_id: int


class IssueTicketRequest(BaseModel):
    request_id: int
    selected_option_id: int
    voucher_batch_id: Optional[int] = None  # Auto-selected if not provided
    pnr: str
    ticket_number: Optional[str] = None
    final_fare_amount: Optional[float] = None
    notes: Optional[str] = None
    ticket_pdf_path: Optional[str] = None


class TravelRequestStatusUpdate(BaseModel):
    status: RequestStatus


class CancelReason(BaseModel):
    message: str


@router.post("/travel-requests", response_model=TravelRequestSchema)
def create_travel_request_workflow(
    request: TravelRequestCreate,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_any_role(UserRole.TRAVEL_DEPT, UserRole.TRAVEL_AGENT))
):
    logger.info("Creating travel request with payload: %s", request.dict())

    try:
        db_request = TravelRequest(**request.model_dump())
        db.add(db_request)
        db.commit()
        db.refresh(db_request)

        # Log activity
        activity = RequestActivity(
            request_id=db_request.id,
            action="REQUEST_CREATED",
            from_status=None,
            to_status=db_request.status.value,
            actor=current_user.email if current_user else None,
            message="Travel request created"
        )
        db.add(activity)
        db.commit()

        # Auto-assign the travel request to the single travel agent
        agent = get_single_agent(db)
        old_status = db_request.status.value
        db_request.agent_id = agent.id
        db_request.status = RequestStatus.ASSIGNED_TO_AGENT

        # Log assignment activity
        assignment_activity = RequestActivity(
            request_id=db_request.id,
            action="ASSIGNED_TO_AGENT",
            from_status=old_status,
            to_status=RequestStatus.ASSIGNED_TO_AGENT.value,
            actor="system",
            message=f"Auto-assigned to agent {agent.name} ({agent.email})"
        )
        db.add(assignment_activity)
        db.commit()
        db.refresh(db_request)

        logger.info("Travel request created with id=%s, assigned to agent_id=%s", db_request.id, db_request.agent_id)
        return db_request
    except Exception:
        logger.exception("Error while creating travel request")
        raise


@router.post("/submit-flight-options", response_model=List[FlightOptionSchema])
def submit_flight_options(
    data: SubmitFlightOptionsRequest,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_travel_agent)
):
    travel_request = db.query(TravelRequest).filter(TravelRequest.id == data.request_id).first()
    if not travel_request:
        raise HTTPException(status_code=404, detail="Travel request not found")

    # Verify the current agent is assigned to this request
    if travel_request.agent_id != current_user.id:
        raise HTTPException(status_code=403, detail="You are not assigned to this travel request")

    if travel_request.status not in [RequestStatus.NEW, RequestStatus.ASSIGNED_TO_AGENT, RequestStatus.OPTIONS_SUBMITTED]:
        raise HTTPException(status_code=400, detail=f"Cannot submit options when status is {travel_request.status.value}")

    created_options = []
    for option_data in data.options:
        option_dict = option_data.model_dump()
        db_option = FlightOption(**option_dict)
        db.add(db_option)
        created_options.append(db_option)

    old_status = travel_request.status.value
    travel_request.status = RequestStatus.OPTIONS_SUBMITTED

    # Log activity
    activity = RequestActivity(
        request_id=travel_request.id,
        action="OPTIONS_SUBMITTED",
        from_status=old_status,
        to_status=RequestStatus.OPTIONS_SUBMITTED.value,
        actor=current_user.email,
        message=f"Agent submitted {len(data.options)} flight options"
    )
    db.add(activity)

    # Notify travel dept users
    travel_dept_users = get_travel_dept_users(db)
    for user in travel_dept_users:
        notification = NotificationCreate(
            user_id=user.id,
            message=f"New flight options submitted for request #{travel_request.id}",
            link=f"/travel/requests/{travel_request.id}"
        )
        crud_notification.create(db, notification)

    db.commit()

    for option in created_options:
        db.refresh(option)

    return created_options


@router.post("/select-option/{request_id}", response_model=TravelRequestSchema)
def select_flight_option(
    request_id: int,
    data: SelectOptionRequest,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_travel_dept)
):
    travel_request = db.query(TravelRequest).filter(TravelRequest.id == request_id).first()
    if not travel_request:
        raise HTTPException(status_code=404, detail="Travel request not found")

    if travel_request.status != RequestStatus.OPTIONS_SUBMITTED:
        raise HTTPException(status_code=400, detail="Travel request must be in OPTIONS_SUBMITTED status")

    flight_option = db.query(FlightOption).filter(
        FlightOption.id == data.option_id,
        FlightOption.request_id == request_id
    ).first()

    if not flight_option:
        raise HTTPException(status_code=404, detail="Flight option not found for this request")

    for option in travel_request.flight_options:
        option.is_selected = False

    flight_option.is_selected = True
    old_status = travel_request.status.value
    travel_request.status = RequestStatus.OPTION_SELECTED

    # Log activity
    activity = RequestActivity(
        request_id=travel_request.id,
        action="OPTION_SELECTED",
        from_status=old_status,
        to_status=RequestStatus.OPTION_SELECTED.value,
        actor=current_user.email,
        message=f"Selected flight option: Onward - {flight_option.onward_airline} {flight_option.onward_flight_number}, Return - {flight_option.return_airline} {flight_option.return_flight_number}"
    )
    db.add(activity)

    db.commit()
    db.refresh(travel_request)
    return travel_request


@router.post("/travel-requests/{request_id}/approve-option", response_model=TravelRequestSchema)
def approve_option(
    request_id: int,
    data: SelectOptionRequest,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_travel_dept)
):
    """
    Approve a flight option for a travel request.
    This is an alias for the select-option endpoint with a more RESTful URL structure.
    """
    travel_request = db.query(TravelRequest).filter(TravelRequest.id == request_id).first()
    if not travel_request:
        raise HTTPException(status_code=404, detail="Travel request not found")

    if travel_request.status != RequestStatus.OPTIONS_SUBMITTED:
        raise HTTPException(status_code=400, detail="Travel request must be in OPTIONS_SUBMITTED status")

    flight_option = db.query(FlightOption).filter(
        FlightOption.id == data.option_id,
        FlightOption.request_id == request_id
    ).first()

    if not flight_option:
        raise HTTPException(status_code=404, detail="Flight option not found for this request")

    # Unselect all other options
    for option in travel_request.flight_options:
        option.is_selected = False

    # Select the chosen option
    flight_option.is_selected = True
    old_status = travel_request.status.value
    travel_request.status = RequestStatus.OPTION_SELECTED

    # Log activity
    activity = RequestActivity(
        request_id=travel_request.id,
        action="OPTION_APPROVED",
        from_status=old_status,
        to_status=RequestStatus.OPTION_SELECTED.value,
        actor=current_user.email,
        message=f"Travel Dept selected option #{flight_option.id}: Onward - {flight_option.onward_airline} {flight_option.onward_flight_number} at {flight_option.onward_departure_time}, Return - {flight_option.return_airline} {flight_option.return_flight_number} at {flight_option.return_departure_time}"
    )
    db.add(activity)

    # Notify the assigned agent
    if travel_request.agent_id:
        notification = NotificationCreate(
            user_id=travel_request.agent_id,
            message=f"Flight option approved for request #{travel_request.id}",
            link=f"/agent/requests/{travel_request.id}"
        )
        crud_notification.create(db, notification)

    db.commit()
    db.refresh(travel_request)
    return travel_request


class ReturnToAgentRequest(BaseModel):
    message: str


@router.post("/travel-requests/{request_id}/return-to-agent", response_model=TravelRequestSchema)
def return_to_agent(
    request_id: int,
    data: ReturnToAgentRequest,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_travel_dept)
):
    """
    Send request back to agent with remarks when Travel Dept doesn't like any options.
    """
    travel_request = db.query(TravelRequest).filter(TravelRequest.id == request_id).first()
    if not travel_request:
        raise HTTPException(status_code=404, detail="Travel request not found")

    if travel_request.status not in [RequestStatus.OPTIONS_SUBMITTED, RequestStatus.OPTION_SELECTED]:
        raise HTTPException(status_code=400, detail="Only requests with submitted options can be returned to agent")

    old_status = travel_request.status.value
    travel_request.status = RequestStatus.ASSIGNED_TO_AGENT

    # Log activity
    activity = RequestActivity(
        request_id=travel_request.id,
        action="REMARKS_TO_AGENT",
        from_status=old_status,
        to_status=RequestStatus.ASSIGNED_TO_AGENT.value,
        actor=current_user.email,
        message=f"Returned to agent: {data.message}"
    )
    db.add(activity)

    # Notify the assigned agent
    if travel_request.agent_id:
        notification = NotificationCreate(
            user_id=travel_request.agent_id,
            message=f"Request #{travel_request.id} returned with feedback",
            link=f"/agent/requests/{travel_request.id}"
        )
        crud_notification.create(db, notification)

    db.commit()
    db.refresh(travel_request)
    return travel_request


class AgentRemarkRequest(BaseModel):
    message: str


@router.post("/travel-requests/{request_id}/agent-remark", response_model=TravelRequestSchema)
def add_agent_remark(
    request_id: int,
    data: AgentRemarkRequest,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_travel_agent)
):
    """
    Allow agent to add a remark/comment to the request without changing status.
    E.g., "No better options available on these dates"
    """
    travel_request = db.query(TravelRequest).filter(TravelRequest.id == request_id).first()
    if not travel_request:
        raise HTTPException(status_code=404, detail="Travel request not found")

    # Verify agent is assigned to this request
    if travel_request.agent_id != current_user.id:
        raise HTTPException(status_code=403, detail="You are not assigned to this travel request")

    # Log activity without changing status
    activity = RequestActivity(
        request_id=travel_request.id,
        action="AGENT_REMARK",
        from_status=None,
        to_status=None,
        actor=current_user.email,
        message=data.message
    )
    db.add(activity)

    db.commit()
    db.refresh(travel_request)
    return travel_request


@router.post("/issue-ticket", response_model=TicketSchema)
def issue_ticket(
    data: IssueTicketRequest,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_any_role(UserRole.TRAVEL_DEPT, UserRole.TRAVEL_AGENT))
):
    travel_request = db.query(TravelRequest).filter(TravelRequest.id == data.request_id).first()
    if not travel_request:
        raise HTTPException(status_code=404, detail="Travel request not found")

    if travel_request.status != RequestStatus.OPTION_SELECTED:
        raise HTTPException(status_code=400, detail="Travel request must be in OPTION_SELECTED status")

    flight_option = db.query(FlightOption).filter(FlightOption.id == data.selected_option_id).first()
    if not flight_option or not flight_option.is_selected:
        raise HTTPException(status_code=400, detail="Invalid or unselected flight option")

    existing_ticket = db.query(Ticket).filter(Ticket.request_id == data.request_id).first()
    if existing_ticket:
        raise HTTPException(status_code=400, detail="Ticket already issued for this request")

    # Auto-select voucher batch if not provided
    if data.voucher_batch_id:
        voucher_batch = db.query(VoucherBatch).filter(VoucherBatch.id == data.voucher_batch_id).first()
        if not voucher_batch:
            raise HTTPException(status_code=404, detail="Voucher batch not found")
        if voucher_batch.used_vouchers >= voucher_batch.total_vouchers:
            raise HTTPException(status_code=400, detail="No vouchers remaining in this batch")
    else:
        # Auto-select: first batch with remaining > 0, preferring earliest expiry
        voucher_batch = (
            db.query(VoucherBatch)
            .filter(VoucherBatch.used_vouchers < VoucherBatch.total_vouchers)
            .order_by(VoucherBatch.expiry_date.asc())
            .first()
        )
        if not voucher_batch:
            raise HTTPException(status_code=400, detail="No vouchers available")

    db_ticket = Ticket(
        request_id=data.request_id,
        selected_option_id=data.selected_option_id,
        voucher_batch_id=voucher_batch.id,
        pnr=data.pnr,
        ticket_number=data.ticket_number or "TBD",
        final_fare_amount=data.final_fare_amount or 0.0,
        notes=data.notes,
        ticket_pdf_path=data.ticket_pdf_path
    )
    db.add(db_ticket)

    voucher_batch.used_vouchers += 1
    old_status = travel_request.status.value
    travel_request.status = RequestStatus.TICKET_ISSUED

    # Log activity
    ticket_info = f"PNR: {data.pnr}"
    if data.ticket_number:
        ticket_info = f"Ticket: {data.ticket_number}, {ticket_info}"
    activity = RequestActivity(
        request_id=travel_request.id,
        action="TICKET_ISSUED",
        from_status=old_status,
        to_status=RequestStatus.TICKET_ISSUED.value,
        actor=current_user.email,
        message=f"Ticket issued: {ticket_info} using voucher batch {voucher_batch.batch_name}"
    )
    db.add(activity)

    # Notify travel dept users that ticket is issued
    travel_dept_users = get_travel_dept_users(db)
    for user in travel_dept_users:
        notification = NotificationCreate(
            user_id=user.id,
            message=f"Ticket issued for request #{travel_request.id}",
            link=f"/travel/requests/{travel_request.id}"
        )
        crud_notification.create(db, notification)

    db.commit()
    db.refresh(db_ticket)
    return db_ticket


@router.patch("/travel-requests/{request_id}/status", response_model=TravelRequestSchema)
def update_travel_request_status(
    request_id: int,
    status_update: TravelRequestStatusUpdate,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(get_current_user)
):
    # Only TRAVEL_DEPT can change status
    if current_user.role != UserRole.TRAVEL_DEPT:
        raise HTTPException(status_code=403, detail="Not authorized")

    travel_request = db.query(TravelRequest).filter(TravelRequest.id == request_id).first()
    if not travel_request:
        raise HTTPException(status_code=404, detail="Request not found")

    old_status = travel_request.status.value
    travel_request.status = status_update.status

    # Log activity
    activity = RequestActivity(
        request_id=travel_request.id,
        action="STATUS_CHANGED",
        from_status=old_status,
        to_status=status_update.status.value,
        actor=current_user.email,
        message=f"Status changed from {old_status} to {status_update.status.value}"
    )
    db.add(activity)

    db.commit()
    db.refresh(travel_request)
    return travel_request


@router.get("/agent/requests", response_model=PaginatedResponse[TravelRequestSchema])
def get_agent_assigned_requests(
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    order_by: Optional[str] = Query("id", description="Field to order by"),
    order_dir: Optional[str] = Query("desc", description="Order direction: asc or desc"),
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_travel_agent)
):
    """Get all travel requests assigned to agents"""
    query = db.query(TravelRequest).filter(
        TravelRequest.status == RequestStatus.ASSIGNED_TO_AGENT
    )

    # Get total count
    total = query.count()

    # Apply ordering
    if hasattr(TravelRequest, order_by):
        column = getattr(TravelRequest, order_by)
        if order_dir == "asc":
            query = query.order_by(asc(column))
        else:
            query = query.order_by(desc(column))

    # Apply pagination
    requests = query.offset(offset).limit(limit).all()

    return PaginatedResponse(
        items=requests,
        total=total,
        limit=limit,
        offset=offset
    )


@router.get("/agent/options", response_model=PaginatedResponse[TravelRequestSchema])
def get_agent_submitted_options(
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    order_by: Optional[str] = Query("id", description="Field to order by"),
    order_dir: Optional[str] = Query("desc", description="Order direction: asc or desc"),
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_travel_agent)
):
    """
    Get all travel requests where the current agent has submitted options.
    Shows requests in OPTIONS_SUBMITTED, OPTION_SELECTED, TICKET_ISSUED, or CANCELLED_REQUEST status.
    """
    logger.info(
        "Agent options list requested by user %s (role=%s)",
        current_user.email,
        current_user.role.value
    )

    query = db.query(TravelRequest).filter(
        TravelRequest.agent_id == current_user.id,
        TravelRequest.status.in_([
            RequestStatus.OPTIONS_SUBMITTED,
            RequestStatus.OPTION_SELECTED,
            RequestStatus.TICKET_ISSUED,
            RequestStatus.CANCELLED_REQUEST
        ])
    )

    # Get total count
    total = query.count()

    # Apply ordering
    if hasattr(TravelRequest, order_by):
        column = getattr(TravelRequest, order_by)
        if order_dir == "asc":
            query = query.order_by(asc(column))
        else:
            query = query.order_by(desc(column))

    # Apply pagination
    requests = query.offset(offset).limit(limit).all()

    return PaginatedResponse(
        items=requests,
        total=total,
        limit=limit,
        offset=offset
    )


@router.post("/travel-requests/{request_id}/cancel", response_model=TravelRequestSchema)
def cancel_travel_request(
    request_id: int,
    reason: CancelReason,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_travel_dept)
):
    """Cancel a travel request (only if not yet ticketed)"""
    travel_request = db.query(TravelRequest).filter(TravelRequest.id == request_id).first()
    if not travel_request:
        raise HTTPException(status_code=404, detail="Travel request not found")

    # Only allow cancellation if not yet ticketed
    if travel_request.status == RequestStatus.TICKET_ISSUED:
        raise HTTPException(status_code=400, detail="Cannot cancel request with issued ticket. Cancel the ticket instead.")

    if travel_request.status in [RequestStatus.CANCELLED_REQUEST, RequestStatus.CANCELLED_TICKET]:
        raise HTTPException(status_code=400, detail="Request is already cancelled.")

    old_status = travel_request.status.value
    travel_request.status = RequestStatus.CANCELLED_REQUEST

    # Log activity
    activity = RequestActivity(
        request_id=travel_request.id,
        action="REQUEST_CANCELLED",
        from_status=old_status,
        to_status=RequestStatus.CANCELLED_REQUEST.value,
        actor=current_user.email,
        message=f"Request cancelled: {reason.message}"
    )
    db.add(activity)

    db.commit()
    db.refresh(travel_request)
    return travel_request


@router.post("/tickets/{ticket_id}/cancel", response_model=TicketSchema)
def cancel_ticket(
    ticket_id: int,
    reason: CancelReason,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_any_role(UserRole.TRAVEL_DEPT, UserRole.FINANCE_ADMIN))
):
    """Cancel a ticket and optionally re-credit the voucher"""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    travel_request = db.query(TravelRequest).filter(TravelRequest.id == ticket.request_id).first()
    if not travel_request:
        raise HTTPException(status_code=404, detail="Travel request not found")

    if travel_request.status == RequestStatus.CANCELLED_TICKET:
        raise HTTPException(status_code=400, detail="Ticket already cancelled")

    old_status = travel_request.status.value
    travel_request.status = RequestStatus.CANCELLED_TICKET

    # Re-credit the voucher
    voucher_batch = db.query(VoucherBatch).filter(VoucherBatch.id == ticket.voucher_batch_id).first()
    if voucher_batch:
        voucher_batch.used_vouchers -= 1

    # Log activity
    activity = RequestActivity(
        request_id=travel_request.id,
        action="TICKET_CANCELLED",
        from_status=old_status,
        to_status=RequestStatus.CANCELLED_TICKET.value,
        actor=current_user.email,
        message=f"Ticket cancelled: {reason.message}"
    )
    db.add(activity)

    db.commit()
    db.refresh(ticket)
    return ticket
