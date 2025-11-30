from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.db.base import get_db
from app.models.flight_option import FlightOption
from app.schemas.flight_option import FlightOption as FlightOptionSchema, FlightOptionCreate, FlightOptionUpdate

router = APIRouter()


@router.get("/", response_model=List[FlightOptionSchema])
def get_flight_options(
    request_id: int = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    query = db.query(FlightOption)
    if request_id is not None:
        query = query.filter(FlightOption.request_id == request_id)
    options = query.offset(skip).limit(limit).all()
    return options


@router.get("/{option_id}", response_model=FlightOptionSchema)
def get_flight_option(option_id: int, db: Session = Depends(get_db)):
    option = db.query(FlightOption).filter(FlightOption.id == option_id).first()
    if not option:
        raise HTTPException(status_code=404, detail="Flight option not found")
    return option


@router.post("/", response_model=FlightOptionSchema)
def create_flight_option(option: FlightOptionCreate, db: Session = Depends(get_db)):
    db_option = FlightOption(**option.model_dump())
    db.add(db_option)
    db.commit()
    db.refresh(db_option)
    return db_option


@router.put("/{option_id}", response_model=FlightOptionSchema)
def update_flight_option(option_id: int, option: FlightOptionUpdate, db: Session = Depends(get_db)):
    db_option = db.query(FlightOption).filter(FlightOption.id == option_id).first()
    if not db_option:
        raise HTTPException(status_code=404, detail="Flight option not found")

    for key, value in option.model_dump(exclude_unset=True).items():
        setattr(db_option, key, value)

    db.commit()
    db.refresh(db_option)
    return db_option


@router.delete("/{option_id}")
def delete_flight_option(option_id: int, db: Session = Depends(get_db)):
    db_option = db.query(FlightOption).filter(FlightOption.id == option_id).first()
    if not db_option:
        raise HTTPException(status_code=404, detail="Flight option not found")

    db.delete(db_option)
    db.commit()
    return {"message": "Flight option deleted successfully"}
