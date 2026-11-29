from typing import Annotated

from fastapi import (
    APIRouter, Depends, HTTPException, Response
)

from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.auth import (
    CurrentUser,
    DUMMY_HASH,
    verify_password,
    create_access_token,
)
from app.rate_limit import check_login_rate_limit

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1, max_length=256)


@router.post("/login")
def login(
    payload: LoginRequest,
    response: Response,
    db: Annotated[Session, Depends(get_db)],
):
    check_login_rate_limit(payload.email)
    user = db.scalar(
        select(User).where(
            User.email == payload.email.strip().lower()
        )
    )

    valid = verify_password(
        payload.password,
        user.password_hash if user else DUMMY_HASH
    )

    if not user or not valid or not user.active:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    response.headers["Cache-Control"] = "no-store"

    return {
        "access_token": create_access_token(user.id),
        "token_type": "bearer"
    }


@router.get("/me")
def get_profile(user: CurrentUser):

    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "department": user.department,
        "manager_id": user.manager_id
    }