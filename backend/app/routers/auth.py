import re
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..auth import create_access_token, get_current_user, hash_password, verify_password
from ..config import settings
from ..database import get_db
from ..models import User
from ..seed import seed_user_workspace

router = APIRouter(prefix="/api/auth", tags=["auth"])


class RegisterRequest(BaseModel):
    username: str
    display_name: str
    password: str
    include_starter_template: bool = True


class LoginRequest(BaseModel):
    username: str
    password: str = ""


class ChangePasswordRequest(BaseModel):
    current_password: str = ""
    new_password: str


def _user_out(user: User) -> dict:
    return {
        "id": user.id,
        "username": user.username,
        "display_name": user.display_name,
        "role": user.role,
        "has_password": bool(user.password_hash),
    }


@router.get("/status")
def auth_status(db: Session = Depends(get_db)):
    users = db.query(User).all()
    default_user = next((u for u in users if u.id == "default"), None)
    return {
        "user_count": len(users),
        "allow_registration": settings.allow_registration,
        "default_account_username": default_user.username if default_user else None,
        "default_password_unset": bool(default_user and not default_user.password_hash),
    }


@router.post("/register")
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if not settings.allow_registration:
        raise HTTPException(status_code=403, detail="Registration is disabled")

    clean_username = re.sub(r"[^a-z0-9_.-]", "", payload.username.strip().lower())
    if len(clean_username) < 2:
        raise HTTPException(status_code=400, detail="Username must be at least 2 alphanumeric characters")
    if len(payload.password) < 4:
        raise HTTPException(status_code=400, detail="Password must be at least 4 characters")

    existing = db.query(User).filter(User.username == clean_username).first()
    if existing:
        raise HTTPException(status_code=409, detail="Username already exists")

    user = User(
        username=clean_username,
        display_name=payload.display_name.strip() or clean_username,
        password_hash=hash_password(payload.password),
        role="member",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    seed_user_workspace(
        db=db,
        user_id=user.id,
        display_name=user.display_name,
        include_starter_template=payload.include_starter_template,
        include_owner_projects=False,
    )

    token = create_access_token(user.id, user.username)
    return {"token": token, "user": _user_out(user)}


@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    clean_username = payload.username.strip().lower()
    user = db.query(User).filter(User.username == clean_username).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid username or password")

    token = create_access_token(user.id, user.username)
    return {"token": token, "user": _user_out(user)}


@router.get("/me")
def me(current_user: User = Depends(get_current_user)):
    return _user_out(current_user)


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.password_hash and not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if len(payload.new_password) < 4:
        raise HTTPException(status_code=400, detail="New password must be at least 4 characters")

    current_user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"updated": True, "has_password": True}
