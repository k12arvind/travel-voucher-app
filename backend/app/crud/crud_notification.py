from sqlalchemy.orm import Session
from typing import List
from app.models.notification import Notification
from app.schemas.notification import NotificationCreate


def create(db: Session, obj_in: NotificationCreate) -> Notification:
    """Create a new notification for a user."""
    obj = Notification(
        user_id=obj_in.user_id,
        message=obj_in.message,
        link=obj_in.link
    )
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


def get_for_user(db: Session, user_id: int, only_unread: bool = False) -> List[Notification]:
    """Get all notifications for a user, optionally filtered to unread only."""
    q = db.query(Notification).filter(Notification.user_id == user_id)
    if only_unread:
        q = q.filter(Notification.is_read == False)
    return q.order_by(Notification.created_at.desc()).all()


def mark_read(db: Session, notification_id: int, user_id: int) -> Notification | None:
    """Mark a specific notification as read."""
    obj = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == user_id
    ).first()
    if not obj:
        return None
    obj.is_read = True
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


def mark_all_read(db: Session, user_id: int) -> None:
    """Mark all notifications for a user as read."""
    db.query(Notification).filter(
        Notification.user_id == user_id,
        Notification.is_read == False
    ).update({"is_read": True})
    db.commit()
