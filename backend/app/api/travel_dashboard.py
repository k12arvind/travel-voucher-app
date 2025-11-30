from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import date
from app.db.base import get_db
from app.models.travel_request import TravelRequest, RequestStatus

router = APIRouter()


@router.get("/travel-dashboard")
def get_travel_dashboard(db: Session = Depends(get_db)):
    """Get dashboard statistics for travel requests"""

    total_requests = db.query(TravelRequest).count()

    new_requests = db.query(TravelRequest).filter(
        TravelRequest.status == RequestStatus.NEW
    ).count()

    upcoming_travel = db.query(TravelRequest).filter(
        TravelRequest.departure_date >= date.today()
    ).count()

    return {
        "total_requests": total_requests,
        "new_requests": new_requests,
        "upcoming_travel": upcoming_travel,
    }
