from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app.api.deps import get_current_active_user
from app.core.database import get_db
from app.models.cart import CartItem
from app.models.product import Product, ProductVariant
from app.models.user import User
from app.schemas.cart import CartAddRequest, CartItemOut, CartSummaryOut, CartUpdateRequest

router = APIRouter(prefix="/cart", tags=["Shopping Cart"])


def _build_cart_summary(db: Session, user_id: int) -> CartSummaryOut:
    rows = (
        db.query(CartItem)
        .options(
            joinedload(CartItem.variant)
            .joinedload(ProductVariant.product)
            .joinedload(Product.images),
            joinedload(CartItem.variant)
            .joinedload(ProductVariant.product)
            .joinedload(Product.brand),
        )
        .filter(CartItem.user_id == user_id)
        .order_by(CartItem.created_at.desc())
        .all()
    )
    items_out: list[CartItemOut] = []
    total_items = 0
    total_amount = Decimal("0.00")

    for row in rows:
        v = row.variant
        if not v or not v.product:
            continue
        p = v.product
        images = sorted(p.images, key=lambda img: (img.sort_order, img.id))
        thumb = images[0].image_url if images else None
        subtotal = Decimal(v.price) * row.quantity
        total_items += row.quantity
        total_amount += subtotal

        items_out.append(
            CartItemOut(
                id=row.id,
                variant_id=v.id,
                product_id=p.id,
                product_name=p.name,
                product_slug=p.slug,
                brand_name=p.brand.name if p.brand else None,
                variant_name=v.name,
                sku=v.sku,
                price=Decimal(v.price),
                stock=v.stock,
                quantity=row.quantity,
                subtotal=subtotal,
                image_url=thumb,
                created_at=row.created_at,
            )
        )

    return CartSummaryOut(
        items=items_out,
        total_items=total_items,
        total_amount=total_amount,
    )


@router.get("", response_model=CartSummaryOut)
def get_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    return _build_cart_summary(db, current_user.id)


@router.post("", response_model=CartSummaryOut, status_code=status.HTTP_201_CREATED)
def add_to_cart(
    payload: CartAddRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    variant = (
        db.query(ProductVariant)
        .options(joinedload(ProductVariant.product))
        .filter(ProductVariant.id == payload.variant_id)
        .first()
    )
    if not variant or not variant.is_active or not variant.product or not variant.product.is_active:
        raise HTTPException(status_code=404, detail="Phân loại sản phẩm không tồn tại hoặc đã ngừng bán.")

    existing = (
        db.query(CartItem)
        .filter(CartItem.user_id == current_user.id, CartItem.variant_id == variant.id)
        .first()
    )
    desired_qty = (existing.quantity if existing else 0) + payload.quantity
    if desired_qty > variant.stock:
        raise HTTPException(
            status_code=400,
            detail=f"Phân loại '{variant.name}' chỉ còn {variant.stock} sản phẩm trong kho.",
        )

    if existing:
        existing.quantity = desired_qty
    else:
        db.add(
            CartItem(
                user_id=current_user.id,
                variant_id=variant.id,
                quantity=payload.quantity,
            )
        )
    db.commit()
    return _build_cart_summary(db, current_user.id)


@router.put("/{item_id}", response_model=CartSummaryOut)
def update_cart_item(
    item_id: int,
    payload: CartUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    item = (
        db.query(CartItem)
        .options(joinedload(CartItem.variant))
        .filter(CartItem.id == item_id, CartItem.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm trong giỏ hàng.")

    if not item.variant or payload.quantity > item.variant.stock:
        avail = item.variant.stock if item.variant else 0
        raise HTTPException(
            status_code=400,
            detail=f"Số lượng vượt quá tồn kho hiện tại ({avail} sản phẩm).",
        )

    item.quantity = payload.quantity
    db.commit()
    return _build_cart_summary(db, current_user.id)


@router.delete("/{item_id}", response_model=CartSummaryOut)
def remove_cart_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    item = (
        db.query(CartItem)
        .filter(CartItem.id == item_id, CartItem.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm trong giỏ hàng.")
    db.delete(item)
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
