import shutil
import uuid
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.api.deps import get_current_active_user, require_admin
from app.core.database import get_db
from app.core.security import get_password_hash, verify_password
from app.models.user import User
from app.schemas.auth import MessageResponse
from app.schemas.user import (
    AdminUserCreate,
    AdminUserUpdate,
    ChangePasswordRequest,
    UserOut,
    UserUpdate,
)

router = APIRouter(prefix="/users", tags=["Users"])
AVATAR_DIR = Path("uploads/avatars")


@router.get("/me", response_model=UserOut)
def get_my_profile(current_user: User = Depends(get_current_active_user)):
    return current_user


@router.put("/me", response_model=UserOut)
def update_my_profile(
    payload: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(current_user, field, value)
    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("/me/change-password", response_model=MessageResponse)
def change_my_password(
    payload: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    if current_user.password_hash:
        if not verify_password(payload.current_password, current_user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Mật khẩu hiện tại không chính xác.",
            )
    current_user.password_hash = get_password_hash(payload.new_password)
    db.commit()
    return MessageResponse(message="Đổi mật khẩu thành công!")


@router.post("/me/avatar", response_model=UserOut)
def upload_my_avatar(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        raise HTTPException(status_code=400, detail="Chỉ hỗ trợ file ảnh JPG, PNG, WEBP, GIF.")
    AVATAR_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"avatar_{current_user.id}_{uuid.uuid4().hex[:8]}{ext}"
    dest = AVATAR_DIR / filename
    with dest.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    current_user.avatar_url = f"/uploads/avatars/{filename}"
    db.commit()
    db.refresh(current_user)
    return current_user


# ==========================================
# ADMIN USER MANAGEMENT (CRUD + LOCK/UNLOCK)
# ==========================================

@router.get("", response_model=list[UserOut])
def admin_list_users(
    q: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    query = db.query(User)
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            or_(
                User.username.ilike(like),
                User.email.ilike(like),
                User.full_name.ilike(like),
                User.phone.ilike(like),
            )
        )
    if role:
        query = query.filter(User.role == role)
    if status_filter:
        query = query.filter(User.status == status_filter)
    return query.order_by(User.created_at.desc()).all()


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def admin_create_user(
    payload: AdminUserCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    username = payload.username.strip()
    email = payload.email.lower().strip()
    if db.query(User).filter(or_(User.username == username, User.email == email)).first():
        raise HTTPException(status_code=400, detail="Tên đăng nhập hoặc email đã tồn tại.")

    user = User(
        username=username,
        email=email,
        password_hash=get_password_hash(payload.password),
        full_name=payload.full_name or username,
        phone=payload.phone,
        address=payload.address,
        role=payload.role,
        status=payload.status,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.patch("/{user_id}", response_model=UserOut)
def admin_update_user(
    user_id: int,
    payload: AdminUserUpdate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Không tìm thấy người dùng.")

    if user.id == admin_user.id and payload.status == "locked":
        raise HTTPException(status_code=400, detail="Không thể tự khóa tài khoản Admin đang đăng nhập.")

    updates = payload.model_dump(exclude_unset=True)
    new_pw = updates.pop("password", None)
    for field, value in updates.items():
        setattr(user, field, value)
    if new_pw:
        user.password_hash = get_password_hash(new_pw)

    db.commit()
    db.refresh(user)
    return user


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    if user_id == admin_user.id:
        raise HTTPException(status_code=400, detail="Không thể tự xóa tài khoản Admin của chính mình.")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Không tìm thấy người dùng.")
    if user.orders:
        raise HTTPException(
            status_code=400,
            detail="Người dùng đã có đơn hàng, vui lòng khóa tài khoản thay vì xóa.",
        )
    db.delete(user)
    db.commit()
    return None
