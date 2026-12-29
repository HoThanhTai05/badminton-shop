from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.api.deps import get_current_active_user, require_admin
from app.core.database import get_db
from app.models.coupon import Coupon
from app.models.user import User
from app.schemas.coupon import (
    CouponCreate,
    CouponOut,
    CouponUpdate,
    CouponValidateRequest,
    CouponValidateResponse,
)
from app.services.order_service import validate_and_compute_coupon

router = APIRouter(prefix="/coupons", tags=["Coupons"])


@router.get("/public", response_model=list[CouponOut])
def list_public_coupons(db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    return (
        db.query(Coupon)
        .filter(
            Coupon.is_active.is_(True),
            Coupon.used_count < Coupon.max_uses,
            or_(Coupon.expires_at.is_(None), Coupon.expires_at > now),
        )
        .order_by(Coupon.created_at.desc())
        .all()
    )


@router.post("/validate", response_model=CouponValidateResponse)
def validate_coupon(
    payload: CouponValidateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_active_user),
):
    coupon, discount_amount = validate_and_compute_coupon(
        db, payload.code, payload.order_subtotal
    )
    disc_fmt = f"{int(discount_amount):,}₫".replace(",", ".")
    return CouponValidateResponse(
        valid=True,
        code=coupon.code,
        discount_type=coupon.discount_type,
        discount_value=coupon.discount_value,
        discount_amount=discount_amount,
        message=f"Áp dụng mã {coupon.code} thành công — giảm {disc_fmt}!",
    )


# ==========================================
# ADMIN COUPON CRUD
# ==========================================

@router.get("", response_model=list[CouponOut])
def admin_list_coupons(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    return db.query(Coupon).order_by(Coupon.created_at.desc()).all()


@router.post("", response_model=CouponOut, status_code=status.HTTP_201_CREATED)
def admin_create_coupon(
    payload: CouponCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    code = payload.code.strip().upper()
    if db.query(Coupon).filter(Coupon.code == code).first():
        raise HTTPException(status_code=400, detail=f"Mã giảm giá '{code}' đã tồn tại.")
    if payload.discount_type == "percent" and payload.discount_value > 100:
        raise HTTPException(status_code=400, detail="Mức giảm theo phần trăm không được vượt quá 100%.")

    coupon = Coupon(
        code=code,
        discount_type=payload.discount_type,
        discount_value=payload.discount_value,
        min_order_amount=payload.min_order_amount,
        max_uses=payload.max_uses,
        used_count=0,
        expires_at=payload.expires_at.replace(tzinfo=None) if payload.expires_at else None,
        is_active=payload.is_active,
    )
    db.add(coupon)
    db.commit()
    db.refresh(coupon)
    return coupon


@router.put("/{coupon_id}", response_model=CouponOut)
def admin_update_coupon(
    coupon_id: int,
    payload: CouponUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    coupon = db.query(Coupon).filter(Coupon.id == coupon_id).first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Không tìm thấy mã giảm giá.")

    updates = payload.model_dump(exclude_unset=True)
    if "code" in updates and updates["code"]:
        new_code = updates["code"].strip().upper()
        if new_code != coupon.code and db.query(Coupon).filter(Coupon.code == new_code).first():
            raise HTTPException(status_code=400, detail=f"Mã giảm giá '{new_code}' đã tồn tại.")
        updates["code"] = new_code

    if "expires_at" in updates and updates["expires_at"] is not None:
        updates["expires_at"] = updates["expires_at"].replace(tzinfo=None)

    for field, value in updates.items():
        setattr(coupon, field, value)

    if coupon.discount_type == "percent" and coupon.discount_value > 100:
        raise HTTPException(status_code=400, detail="Mức giảm theo phần trăm không được vượt quá 100%.")

    db.commit()
    db.refresh(coupon)
    return coupon


@router.delete("/{coupon_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_coupon(
    coupon_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    coupon = db.query(Coupon).filter(Coupon.id == coupon_id).first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Không tìm thấy mã giảm giá.")
    db.delete(coupon)
    db.commit()
    return None
