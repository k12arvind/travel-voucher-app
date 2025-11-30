from fastapi import APIRouter, Depends, HTTPException, status, Cookie
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from datetime import timedelta
from jose import jwt, JWTError
from app.db.base import get_db
from app.core.security import (
    authenticate_user,
    create_access_token,
    create_refresh_token,
    get_current_user,
    get_password_hash
)
from app.core.config import settings
from app.models.user_account import UserAccount
from app.schemas.user_account import (
    UserAccountCreate,
    UserAccount as UserAccountSchema,
    Token,
    UserAccountLogin
)

router = APIRouter()


@router.post("/register", response_model=UserAccountSchema)
def register(user_data: UserAccountCreate, db: Session = Depends(get_db)):
    existing_user = db.query(UserAccount).filter(UserAccount.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    hashed_password = get_password_hash(user_data.password)
    db_user = UserAccount(
        name=user_data.name,
        email=user_data.email,
        password_hash=hashed_password,
        role=user_data.role
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user


@router.post("/login")
def login(login_data: UserAccountLogin, db: Session = Depends(get_db)):
    user = authenticate_user(db, login_data.email, login_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Set token expiry based on remember_me flag
    remember_me = login_data.remember_me
    if remember_me:
        access_token_expires = timedelta(days=7)
    else:
        access_token_expires = timedelta(hours=2)

    access_token = create_access_token(
        data={"sub": user.email, "role": user.role.value},
        expires_delta=access_token_expires
    )

    # Create refresh token
    refresh_token_expires = timedelta(days=14)
    refresh_token = create_refresh_token(
        data={"sub": user.email, "role": user.role.value},
        expires_delta=refresh_token_expires
    )

    # Return access token in JSON and set refresh token in HTTP-only cookie
    response = JSONResponse(
        content={
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "role": user.role.value,
                "is_active": user.is_active
            },
            "role": user.role.value
        }
    )
    response.set_cookie(
        "refresh_token",
        refresh_token,
        httponly=True,
        secure=False,  # set True in production over HTTPS
        samesite="lax",
        max_age=int(refresh_token_expires.total_seconds()),
    )
    return response


@router.post("/token", response_model=Token)
def login_oauth2(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    user = authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(data={"sub": user.email})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }


@router.post("/refresh")
def refresh_token(refresh_token: str = Cookie(None)):
    if refresh_token is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing refresh token"
        )

    try:
        payload = jwt.decode(
            refresh_token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
        )
        if payload.get("type") != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type"
            )

        username = payload.get("sub")
        role = payload.get("role")

    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token"
        )

    # Create new access token
    access_token_expires = timedelta(hours=2)
    new_access_token = create_access_token(
        data={"sub": username, "role": role},
        expires_delta=access_token_expires,
    )

    return {
        "access_token": new_access_token,
        "token_type": "bearer",
        "role": role
    }


@router.get("/me", response_model=UserAccountSchema)
async def get_me(current_user: UserAccount = Depends(get_current_user)):
    return current_user
