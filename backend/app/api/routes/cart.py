from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app.api.deps import get_current_active_user
from app.core.database import get_db
from app.models.cart import CartItem
from app.models.product import Product
from app.models.user import User
from app.schemas.cart import CartItemCreate, CartItemOut, CartItemUpdate, CartSummaryOut

router = APIRouter(prefix="/cart", tags=["Cart"])


def _build_cart_summary(db: Session, user_id: int) -> CartSummaryOut:
    rows = (
        db.query(CartItem)
        .options(joinedload(CartItem.product).joinedload(Product.category))
        .filter(CartItem.user_id == user_id)
        .order_by(CartItem.created_at.desc())
        .all()
    )
    items: list[CartItemOut] = []
    total_items = 0
    total_amount = Decimal("0.00")

    for row in rows:
        subtotal = Decimal(row.product.price) * row.quantity
        total_items += row.quantity
        total_amount += subtotal
        items.append(
            CartItemOut(
                id=row.id,
                product_id=row.product_id,
                quantity=row.quantity,
                subtotal=subtotal,
                product=row.product,
            )
        )

    return CartSummaryOut(
        items=items,
        total_items=total_items,
        total_amount=total_amount,
    )


@router.get("", response_model=CartSummaryOut)
def get_my_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    return _build_cart_summary(db, current_user.id)


@router.post("", response_model=CartSummaryOut, status_code=status.HTTP_201_CREATED)
def add_to_cart(
    payload: CartItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    product = (
        db.query(Product)
        .filter(Product.id == payload.product_id, Product.is_active.is_(True))
        .first()
    )
    if not product:
        raise HTTPException(status_code=404, detail="Sản phẩm không tồn tại hoặc đã ngừng bán.")

    cart_item = (
        db.query(CartItem)
        .filter(
            CartItem.user_id == current_user.id,
            CartItem.product_id == payload.product_id,
        )
        .first()
    )

    new_qty = (cart_item.quantity if cart_item else 0) + payload.quantity
    if new_qty > product.stock:
        raise HTTPException(
            status_code=400,
            detail=f"Số lượng vượt quá tồn kho hiện tại ({product.stock} sản phẩm).",
        )

    if cart_item:
        cart_item.quantity = new_qty
    else:
        db.add(
            CartItem(
                user_id=current_user.id,
                product_id=payload.product_id,
                quantity=payload.quantity,
            )
        )

    db.commit()
    return _build_cart_summary(db, current_user.id)


@router.put("/{item_id}", response_model=CartSummaryOut)
def update_cart_item(
    item_id: int,
    payload: CartItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    cart_item = (
        db.query(CartItem)
        .options(joinedload(CartItem.product))
        .filter(CartItem.id == item_id, CartItem.user_id == current_user.id)
        .first()
    )
    if not cart_item:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm trong giỏ hàng.")

    if payload.quantity > cart_item.product.stock:
        raise HTTPException(
            status_code=400,
            detail=f"Số lượng vượt quá tồn kho hiện tại ({cart_item.product.stock} sản phẩm).",
        )

    cart_item.quantity = payload.quantity
    db.commit()
    return _build_cart_summary(db, current_user.id)


@router.delete("/{item_id}", response_model=CartSummaryOut)
def remove_cart_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    cart_item = (
        db.query(CartItem)
        .filter(CartItem.id == item_id, CartItem.user_id == current_user.id)
        .first()
    )
    if not cart_item:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm trong giỏ hàng.")

    db.delete(cart_item)
    db.commit()
    return _build_cart_summary(db, current_user.id)


@router.delete("", response_model=CartSummaryOut)
def clear_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    db.query(CartItem).filter(CartItem.user_id == current_user.id).delete()
    db.commit()
    return _build_cart_summary(db, current_user.id)
