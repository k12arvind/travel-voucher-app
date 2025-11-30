from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import logging

from app.db.base import get_db
from app.models.user_account import UserAccount, UserRole
from app.schemas.travel_settings import TravelSettingsRead, TravelSettingsUpdate
from app.crud import crud_travel_settings
from app.core.security import require_role

logger = logging.getLogger(__name__)
router = APIRouter()

require_travel_dept = require_role(UserRole.TRAVEL_DEPT)


@router.get("/travel-settings", response_model=TravelSettingsRead)
def get_travel_settings(
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_travel_dept)
):
    """
    Get travel workflow settings (admin only).

    Returns the singleton travel settings configuration.
    """
    logger.info("Travel settings requested by %s (role=%s)", current_user.email, current_user.role.value)
    return crud_travel_settings.get_or_create_settings(db)


@router.put("/travel-settings", response_model=TravelSettingsRead)
def update_travel_settings(
    payload: TravelSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(require_travel_dept)
):
    """
    Update travel workflow settings (admin only).

    Updates the singleton travel settings configuration.
    """
    logger.info(
        "Travel settings update by %s (role=%s): %s",
        current_user.email,
        current_user.role.value,
        payload.model_dump()
    )
    return crud_travel_settings.update_settings(db, payload)
