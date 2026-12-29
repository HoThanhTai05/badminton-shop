import secrets
from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional
from fastapi import HTTPException
from sqlalchemy.orm import Session, joinedload
from app.models.cart import CartItem
from app.models.coupon import Coupon
from app.models.order import Order, OrderItem, Payment
from app.models.product import ProductVariant

FREE_SHIPPING_THRESHOLD = Decimal("1500000")
STANDARD_SHIPPING_FEE = Decimal("30000")


def generate_order_code() -> str:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d")
    return f"SP-{stamp}-{secrets.token_hex(3).upper()}"


def calculate_shipping_fee(subtotal: Decimal) -> Decimal:
    if subtotal >= FREE_SHIPPING_THRESHOLD or subtotal == 0:
        return Decimal("0.00")
    return STANDARD_SHIPPING_FEE


def validate_and_compute_coupon(
    db: Session,
    coupon_code: str,
    subtotal: Decimal,
) -> tuple[Coupon, Decimal]:
    code = coupon_code.strip().upper()
    coupon = db.query(Coupon).filter(Coupon.code == code).first()
    if not coupon or not coupon.is_active:
        raise HTTPException(status_code=400, detail="Mã giảm giá không tồn tại hoặc đã bị tắt.")

    now = datetime.now(timezone.utc).replace(tzinfo=None)
    if coupon.expires_at and coupon.expires_at < now:
        raise HTTPException(status_code=400, detail="Mã giảm giá đã hết hạn sử dụng.")

    if coupon.used_count >= coupon.max_uses:
        raise HTTPException(status_code=400, detail="Mã giảm giá đã hết lượt sử dụng.")

    if subtotal < Decimal(coupon.min_order_amount):
        min_fmt = f"{int(coupon.min_order_amount):,}₫".replace(",", ".")
        raise HTTPException(
            status_code=400,
            detail=f"Đơn hàng cần đạt tối thiểu {min_fmt} để áp dụng mã {coupon.code}.",
        )

    if coupon.discount_type == "percent":
        discount = (subtotal * Decimal(coupon.discount_value) / Decimal("100")).quantize(
            Decimal("1")
        )
    else:
        discount = Decimal(coupon.discount_value)

    if discount > subtotal:
        discount = subtotal

    return coupon, discount


def create_order_from_cart(
    db: Session,
    user_id: int,
    receiver_name: str,
    receiver_phone: str,
    shipping_address: str,
    note: Optional[str],
    coupon_code: Optional[str],
    payment_method: str,
) -> tuple[Order, Payment]:
    cart_items = (
        db.query(CartItem)
        .options(
            joinedload(CartItem.variant).joinedload(ProductVariant.product),
        )
        .filter(CartItem.user_id == user_id)
        .all()
    )
    if not cart_items:
        raise HTTPException(status_code=400, detail="Giỏ hàng đang trống.")

    subtotal = Decimal("0.00")
    order_items: list[OrderItem] = []

    for ci in cart_items:
        variant = ci.variant
        if not variant or not variant.is_active or not variant.product or not variant.product.is_active:
            raise HTTPException(
                status_code=400,
                detail="Có biến thể sản phẩm trong giỏ hàng hiện không còn khả dụng.",
            )
        if ci.quantity > variant.stock:
            raise HTTPException(
                status_code=400,
                detail=f"'{variant.product.name} ({variant.name})' chỉ còn {variant.stock} trong kho.",
            )

        line_price = Decimal(variant.price)
        subtotal += line_price * ci.quantity
        order_items.append(
            OrderItem(
                variant_id=variant.id,
                product_name=variant.product.name,
                variant_name=variant.name,
                price=line_price,
                quantity=ci.quantity,
            )
        )
        variant.stock -= ci.quantity

    shipping_fee = calculate_shipping_fee(subtotal)
    discount_amount = Decimal("0.00")
    applied_coupon: Optional[Coupon] = None

    if coupon_code and coupon_code.strip():
        applied_coupon, discount_amount = validate_and_compute_coupon(db, coupon_code, subtotal)
        applied_coupon.used_count += 1

    total_amount = subtotal + shipping_fee - discount_amount
    if total_amount < Decimal("0.00"):
        total_amount = Decimal("0.00")

    order = Order(
        order_code=generate_order_code(),
        user_id=user_id,
        receiver_name=receiver_name.strip(),
        receiver_phone=receiver_phone.strip(),
        shipping_address=shipping_address.strip(),
        note=note.strip() if note else None,
        shipping_fee=shipping_fee,
        discount_amount=discount_amount,
        total_amount=total_amount,
        status="pending",
        items=order_items,
    )
    db.add(order)
    db.flush()

    payment = Payment(
        order_id=order.id,
        method=payment_method,
        amount=total_amount,
        status="pending",
    )
    db.add(payment)

    # Clear user's cart
    db.query(CartItem).filter(CartItem.user_id == user_id).delete()
    db.commit()

    order = (
        db.query(Order)
        .options(
            joinedload(Order.items),
            joinedload(Order.payments),
            joinedload(Order.user),
        )
        .filter(Order.id == order.id)
        .first()
    )
    payment = order.payments[0]
    return order, payment


def restore_order_stock(db: Session, order: Order) -> None:
    """Return reserved stock back to product_variants when cancelling an order."""
    for item in order.items:
        variant = db.query(ProductVariant).filter(ProductVariant.id == item.variant_id).first()
        if variant:
            variant.stock += item.quantity
