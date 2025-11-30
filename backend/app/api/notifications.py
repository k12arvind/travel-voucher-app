from typing import List
import logging

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.user_account import UserAccount
from app.schemas.notification import Notification as NotificationSchema
from app.crud import crud_notification
from app.core.security import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/notifications", response_model=List[NotificationSchema])
async def list_notifications(
    only_unread: bool = Query(False, description="Only return unread notifications"),
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(get_current_user),
):
    """Get all notifications for the current user."""
    notifications = crud_notification.get_for_user(db, current_user.id, only_unread)
    logger.info(f"User {current_user.email} retrieved {len(notifications)} notifications (only_unread={only_unread})")
    return notifications


@router.post("/notifications/{notification_id}/read", response_model=NotificationSchema)
async def mark_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(get_current_user),
):
    """Mark a specific notification as read."""
    notification = crud_notification.mark_read(db, notification_id, current_user.id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    logger.info(f"User {current_user.email} marked notification #{notification_id} as read")
    return notification


@router.post("/notifications/read-all")
async def mark_all_notifications_read(
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(get_current_user),
):
    """Mark all notifications for the current user as read."""
    crud_notification.mark_all_read(db, current_user.id)
    logger.info(f"User {current_user.email} marked all notifications as read")
    return {"status": "ok"}
