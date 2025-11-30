from sqlalchemy.orm import Session
from app.models.travel_settings import TravelSettings
from app.schemas.travel_settings import TravelSettingsUpdate

DEFAULT_ID = 1


def get_or_create_settings(db: Session) -> TravelSettings:
    """Get the singleton travel settings, creating with defaults if it doesn't exist."""
    settings = db.query(TravelSettings).filter(TravelSettings.id == DEFAULT_ID).first()
    if not settings:
        settings = TravelSettings(id=DEFAULT_ID)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


def update_settings(db: Session, obj_in: TravelSettingsUpdate) -> TravelSettings:
    """Update the singleton travel settings."""
    settings = get_or_create_settings(db)
    for field, value in obj_in.model_dump().items():
        setattr(settings, field, value)
    db.add(settings)
    db.commit()
    db.refresh(settings)
    return settings
