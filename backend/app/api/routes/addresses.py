from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api.deps import get_current_active_user
from app.core.database import get_db
from app.models.user import User, UserAddress
from app.schemas.user import UserAddressCreate, UserAddressOut, UserAddressUpdate

router = APIRouter(prefix="/addresses", tags=["User Addresses"])


@router.get("", response_model=list[UserAddressOut])
def list_my_addresses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    return (
        db.query(UserAddress)
        .filter(UserAddress.user_id == current_user.id)
        .order_by(UserAddress.is_default.desc(), UserAddress.id.desc())
        .all()
    )


@router.post("", response_model=UserAddressOut, status_code=status.HTTP_201_CREATED)
def create_my_address(
    payload: UserAddressCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    existing_count = (
        db.query(UserAddress).filter(UserAddress.user_id == current_user.id).count()
    )
    make_default = payload.is_default or existing_count == 0
    if make_default:
        db.query(UserAddress).filter(UserAddress.user_id == current_user.id).update(
            {"is_default": False}
        )

    addr = UserAddress(
        user_id=current_user.id,
        receiver_name=payload.receiver_name.strip(),
        receiver_phone=payload.receiver_phone.strip(),
        shipping_address=payload.shipping_address.strip(),
        is_default=make_default,
    )
    db.add(addr)
    db.commit()
    db.refresh(addr)
    return addr


@router.put("/{address_id}", response_model=UserAddressOut)
def update_my_address(
    address_id: int,
    payload: UserAddressUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    addr = (
        db.query(UserAddress)
        .filter(UserAddress.id == address_id, UserAddress.user_id == current_user.id)
        .first()
    )
    if not addr:
        raise HTTPException(status_code=404, detail="Không tìm thấy địa chỉ nhận hàng.")

    updates = payload.model_dump(exclude_unset=True)
    if updates.get("is_default") is True:
        db.query(UserAddress).filter(UserAddress.user_id == current_user.id).update(
            {"is_default": False}
        )

    for field, value in updates.items():
        setattr(addr, field, value.strip() if isinstance(value, str) else value)

    db.commit()
    db.refresh(addr)
    return addr


@router.patch("/{address_id}/default", response_model=UserAddressOut)
def set_default_address(
    address_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    addr = (
        db.query(UserAddress)
        .filter(UserAddress.id == address_id, UserAddress.user_id == current_user.id)
        .first()
    )
    if not addr:
        raise HTTPException(status_code=404, detail="Không tìm thấy địa chỉ nhận hàng.")

    db.query(UserAddress).filter(UserAddress.user_id == current_user.id).update(
        {"is_default": False}
    )
    addr.is_default = True
    db.commit()
    db.refresh(addr)
    return addr


@router.delete("/{address_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_my_address(
    address_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    addr = (
        db.query(UserAddress)
        .filter(UserAddress.id == address_id, UserAddress.user_id == current_user.id)
        .first()
    )
    if not addr:
        raise HTTPException(status_code=404, detail="Không tìm thấy địa chỉ nhận hàng.")

    was_default = addr.is_default
    db.delete(addr)
    db.commit()

    if was_default:
        next_addr = (
            db.query(UserAddress)
            .filter(UserAddress.user_id == current_user.id)
            .order_by(UserAddress.id.desc())
            .first()
        )
        if next_addr:
            next_addr.is_default = True
            db.commit()
    return None
