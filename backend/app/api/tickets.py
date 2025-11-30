from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, asc
from typing import List, Optional
from app.db.base import get_db
from app.models.ticket import Ticket
from app.schemas.ticket import Ticket as TicketSchema, TicketCreate, TicketUpdate
from app.schemas.pagination import PaginatedResponse

router = APIRouter()


@router.get("/", response_model=PaginatedResponse[TicketSchema])
def get_tickets(
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    order_by: Optional[str] = Query("id", description="Field to order by"),
    order_dir: Optional[str] = Query("desc", description="Order direction: asc or desc"),
    db: Session = Depends(get_db)
):
    query = db.query(Ticket)

    # Get total count
    total = query.count()

    # Apply ordering
    if hasattr(Ticket, order_by):
        column = getattr(Ticket, order_by)
        if order_dir == "asc":
            query = query.order_by(asc(column))
        else:
            query = query.order_by(desc(column))

    # Apply pagination
    tickets = query.offset(offset).limit(limit).all()

    return PaginatedResponse(
        items=tickets,
        total=total,
        limit=limit,
        offset=offset
    )


@router.get("/{ticket_id}", response_model=TicketSchema)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.post("/", response_model=TicketSchema)
def create_ticket(ticket: TicketCreate, db: Session = Depends(get_db)):
    db_ticket = Ticket(**ticket.model_dump())
    db.add(db_ticket)
    db.commit()
    db.refresh(db_ticket)
    return db_ticket


@router.put("/{ticket_id}", response_model=TicketSchema)
def update_ticket(ticket_id: int, ticket: TicketUpdate, db: Session = Depends(get_db)):
    db_ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not db_ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    for key, value in ticket.model_dump(exclude_unset=True).items():
        setattr(db_ticket, key, value)

    db.commit()
    db.refresh(db_ticket)
    return db_ticket


@router.delete("/{ticket_id}")
def delete_ticket(ticket_id: int, db: Session = Depends(get_db)):
    db_ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not db_ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    db.delete(db_ticket)
    db.commit()
    return {"message": "Ticket deleted successfully"}
