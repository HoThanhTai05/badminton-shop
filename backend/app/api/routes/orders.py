import secrets
from datetime import datetime, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload
from app.api.deps import get_current_active_user, require_admin
from app.core.database import get_db
from app.models.cart import CartItem
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.models.user import User
from app.schemas.order import DashboardStatsOut, OrderCreate, OrderOut, OrderStatusUpdate

router = APIRouter(prefix="/orders", tags=["Orders"])


def _generate_order_code() -> str:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d")
    suffix = secrets.token_hex(3).upper()
    return f"AN-{stamp}-{suffix}"


@router.get("/my", response_model=list[OrderOut])
def list_my_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    return (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_order_from_cart(
    payload: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    cart_items = (
        db.query(CartItem)
        .options(joinedload(CartItem.product))
        .filter(CartItem.user_id == current_user.id)
        .all()
    )
    if not cart_items:
        raise HTTPException(status_code=400, detail="Giỏ hàng đang trống.")

    total_amount = Decimal("0.00")
    order_items: list[OrderItem] = []

    for ci in cart_items:
        product = ci.product
        if not product or not product.is_active:
            raise HTTPException(
                status_code=400,
                detail="Một số sản phẩm trong giỏ hiện không còn khả dụng.",
            )
        if ci.quantity > product.stock:
            raise HTTPException(
                status_code=400,
                detail=f"Sản phẩm '{product.name}' chỉ còn {product.stock} trong kho.",
            )

        subtotal = Decimal(product.price) * ci.quantity
        total_amount += subtotal
        order_items.append(
            OrderItem(
                product_id=product.id,
                product_name=product.name,
                product_image=product.image_url,
                unit_price=product.price,
                quantity=ci.quantity,
                subtotal=subtotal,
            )
        )
        product.stock -= ci.quantity

    order = Order(
        order_code=_generate_order_code(),
        user_id=current_user.id,
        status="Pending",
        total_amount=total_amount,
        shipping_name=payload.shipping_name,
        shipping_phone=payload.shipping_phone,
        shipping_address=payload.shipping_address,
        note=payload.note,
        items=order_items,
    )
    db.add(order)
    db.query(CartItem).filter(CartItem.user_id == current_user.id).delete()
    db.commit()

    return (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.id == order.id)
        .first()
    )


@router.get("/admin/stats", response_model=DashboardStatsOut)
def get_admin_dashboard_stats(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    total_revenue = (
        db.query(func.coalesce(func.sum(Order.total_amount), 0))
        .filter(Order.status.in_(["Paid", "Shipping", "Completed"]))
        .scalar()
    )
    total_orders = db.query(func.count(Order.id)).scalar() or 0
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_products = db.query(func.count(Product.id)).scalar() or 0

    status_rows = (
        db.query(Order.status, func.count(Order.id))
        .group_by(Order.status)
        .all()
    )
    orders_by_status = {
        "Pending": 0,
        "Paid": 0,
        "Shipping": 0,
        "Completed": 0,
        "Cancelled": 0,
    }
    for st, count in status_rows:
        orders_by_status[st] = count

    return DashboardStatsOut(
        total_revenue=Decimal(total_revenue),
        total_orders=total_orders,
        total_users=total_users,
        total_products=total_products,
        orders_by_status=orders_by_status,
    )


@router.get("", response_model=list[OrderOut])
def list_all_orders_admin(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    return (
        db.query(Order)
        .options(joinedload(Order.items))
        .order_by(Order.created_at.desc())
        .all()
    )


@router.get("/{order_id}", response_model=OrderOut)
def get_order_detail(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng.")
    if current_user.role != "admin" and order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Bạn không có quyền xem đơn hàng này.")
    return order


@router.patch("/{order_id}/status", response_model=OrderOut)
def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng.")

    order.status = payload.status
    db.commit()
    db.refresh(order)
    return order
