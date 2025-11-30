from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, asc
from typing import List, Optional
from datetime import date
import logging
from app.db.base import get_db
from app.models.travel_request import TravelRequest
from app.schemas.travel_request import TravelRequest as TravelRequestSchema, TravelRequestCreate, TravelRequestUpdate
from app.schemas.pagination import PaginatedResponse

# Rebuild TravelRequest schema to resolve any forward references
TravelRequestSchema.model_rebuild()

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/", response_model=PaginatedResponse[TravelRequestSchema])
def get_travel_requests(
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    order_by: Optional[str] = Query("id", description="Field to order by"),
    order_dir: Optional[str] = Query("desc", description="Order direction: asc or desc"),
    status: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    employee_name: Optional[str] = Query(None),
    from_date: Optional[date] = Query(None),
    to_date: Optional[date] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(TravelRequest)

    if status:
        query = query.filter(TravelRequest.status == status)
    if department:
        query = query.filter(TravelRequest.department.ilike(f"%{department}%"))
    if employee_name:
        query = query.filter(TravelRequest.employee_name.ilike(f"%{employee_name}%"))
    if from_date:
        query = query.filter(TravelRequest.departure_date >= from_date)
    if to_date:
        query = query.filter(TravelRequest.departure_date <= to_date)

    # Get total count before pagination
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

    logger.info("Returning %d travel requests (total=%d)", len(requests), total)

    return PaginatedResponse(
        items=requests,
        total=total,
        limit=limit,
        offset=offset
    )


@router.get("/{request_id}", response_model=TravelRequestSchema)
def get_travel_request(request_id: int, db: Session = Depends(get_db)):
    request = db.query(TravelRequest).filter(TravelRequest.id == request_id).first()
    if not request:
        raise HTTPException(status_code=404, detail="Travel request not found")
    return request


@router.post("/", response_model=TravelRequestSchema)
def create_travel_request(request: TravelRequestCreate, db: Session = Depends(get_db)):
    db_request = TravelRequest(**request.model_dump())
    db.add(db_request)
    db.commit()
    db.refresh(db_request)
    return db_request


@router.put("/{request_id}", response_model=TravelRequestSchema)
def update_travel_request(request_id: int, request: TravelRequestUpdate, db: Session = Depends(get_db)):
    db_request = db.query(TravelRequest).filter(TravelRequest.id == request_id).first()
    if not db_request:
        raise HTTPException(status_code=404, detail="Travel request not found")

    for key, value in request.model_dump(exclude_unset=True).items():
        setattr(db_request, key, value)

    db.commit()
    db.refresh(db_request)
    return db_request


@router.delete("/{request_id}")
def delete_travel_request(request_id: int, db: Session = Depends(get_db)):
    db_request = db.query(TravelRequest).filter(TravelRequest.id == request_id).first()
    if not db_request:
        raise HTTPException(status_code=404, detail="Travel request not found")

    db.delete(db_request)
    db.commit()
    return {"message": "Travel request deleted successfully"}
