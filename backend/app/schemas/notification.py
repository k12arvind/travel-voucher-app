from datetime import datetime
from pydantic import BaseModel


class NotificationBase(BaseModel):
    message: str
    link: str | None = None


class NotificationCreate(NotificationBase):
    user_id: int


class Notification(NotificationBase):
    id: int
    user_id: int
    created_at: datetime
    is_read: bool

    class Config:
        from_attributes = True


class NotificationUpdate(BaseModel):
    is_read: bool
