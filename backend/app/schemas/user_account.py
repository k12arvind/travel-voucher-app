from pydantic import BaseModel, EmailStr
from app.models.user_account import UserRole


class UserAccountBase(BaseModel):
    name: str
    email: EmailStr
    role: UserRole


class UserAccountCreate(UserAccountBase):
    password: str


class UserAccountLogin(BaseModel):
    email: EmailStr
    password: str
    remember_me: bool = False


class UserAccount(UserAccountBase):
    id: int
    is_active: bool

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserAccount
    role: str


class TokenData(BaseModel):
    email: str | None = None
    role: str | None = None
