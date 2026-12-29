from collections import defaultdict
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload
from app.api.deps import get_current_active_user, require_admin
from app.core.database import get_db
from app.models.order import Order, OrderItem, Payment
from app.models.product import Product, ProductVariant
from app.models.user import User
from app.schemas.order import (
    AdminDashboardStats,
    LowStockVariantOut,
    OrderCreateRequest,
    OrderItemOut,
    OrderOut,
    OrderStatusUpdateRequest,
    PaymentOut,
    RevenuePoint,
    TopProductStat,
)
from app.services.email_service import send_order_confirmation_email
from app.services.order_service import create_order_from_cart, restore_order_stock

router = APIRouter(prefix="/orders", tags=["Orders"])


def _serialize_order(o: Order) -> OrderOut:
    return OrderOut(
        id=o.id,
        order_code=o.order_code,
        user_id=o.user_id,
        receiver_name=o.receiver_name,
        receiver_phone=o.receiver_phone,
        shipping_address=o.shipping_address,
        note=o.note,
        shipping_fee=Decimal(o.shipping_fee),
        discount_amount=Decimal(o.discount_amount),
        total_amount=Decimal(o.total_amount),
        status=o.status,
        created_at=o.created_at,
        updated_at=o.updated_at,
        user_email=o.user.email if o.user else None,
        items=[
            OrderItemOut(
                id=it.id,
                variant_id=it.variant_id,
                product_name=it.product_name,
                variant_name=it.variant_name,
                price=Decimal(it.price),
                quantity=it.quantity,
                subtotal=Decimal(it.price) * it.quantity,
            )
            for it in o.items
        ],
        payments=[PaymentOut.model_validate(p) for p in o.payments],
    )


def _base_order_query(db: Session):
    return db.query(Order).options(
        joinedload(Order.items),
        joinedload(Order.payments),
        joinedload(Order.user),
    )


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_order(
    payload: OrderCreateRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    order, payment = create_order_from_cart(
        db=db,
        user_id=current_user.id,
        receiver_name=payload.receiver_name,
        receiver_phone=payload.receiver_phone,
        shipping_address=payload.shipping_address,
        note=payload.note,
        coupon_code=payload.coupon_code,
        payment_method=payload.payment_method,
    )

    # Send electronic invoice email immediately for COD orders
    if payload.payment_method == "cod" and current_user.email:
        background_tasks.add_task(
            send_order_confirmation_email, current_user.email, order, "cod"
        )

    return _serialize_order(order)


@router.get("/my", response_model=list[OrderOut])
def list_my_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    orders = (
        _base_order_query(db)
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return [_serialize_order(o) for o in orders]


@router.get("/admin/stats", response_model=AdminDashboardStats)
def admin_dashboard_stats(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    orders = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payments))
        .all()
    )
    total_users = db.query(User).count()
    total_products = db.query(Product).count()

    # Low stock alert: product_variants with stock <= 5
    low_stock_rows = (
        db.query(ProductVariant)
        .options(
            joinedload(ProductVariant.product).joinedload(Product.brand),
        )
        .filter(ProductVariant.is_active.is_(True), ProductVariant.stock <= 5)
        .order_by(ProductVariant.stock.asc(), ProductVariant.id.asc())
        .all()
    )
    low_stock_variants = [
        LowStockVariantOut(
            variant_id=v.id,
            product_id=v.product_id,
            product_name=v.product.name if v.product else "",
            product_slug=v.product.slug if v.product else "",
            brand_name=v.product.brand.name if (v.product and v.product.brand) else "",
            sku=v.sku,
            variant_name=v.name,
            price=Decimal(v.price),
            stock=v.stock,
        )
        for v in low_stock_rows
    ]

    status_counts = defaultdict(int)
    total_revenue = Decimal("0.00")

    now = datetime.now(timezone.utc).replace(tzinfo=None)
    day_buckets: dict[str, dict] = {}
    for offset in range(6, -1, -1):
        d = (now - timedelta(days=offset)).strftime("%d/%m")
        day_buckets[d] = {"revenue": Decimal("0.00"), "orders": 0}

    month_buckets: dict[str, dict] = {}
    cur_y, cur_m = now.year, now.month
    months_order = []
    for _ in range(6):
        months_order.append(f"{cur_m:02d}/{cur_y}")
        cur_m -= 1
        if cur_m == 0:
            cur_m = 12
            cur_y -= 1
    for m_label in reversed(months_order):
        month_buckets[m_label] = {"revenue": Decimal("0.00"), "orders": 0}

    product_sales: dict[str, dict] = defaultdict(
        lambda: {"total_sold": 0, "revenue": Decimal("0.00")}
    )

    for o in orders:
        status_counts[o.status] += 1
        if o.status != "cancelled":
            amount = Decimal(o.total_amount)
            total_revenue += amount

            day_key = o.created_at.strftime("%d/%m")
            if day_key in day_buckets:
                day_buckets[day_key]["revenue"] += amount
                day_buckets[day_key]["orders"] += 1

            month_key = o.created_at.strftime("%m/%Y")
            if month_key in month_buckets:
                month_buckets[month_key]["revenue"] += amount
                month_buckets[month_key]["orders"] += 1

            for item in o.items:
                product_sales[item.product_name]["total_sold"] += item.quantity
                product_sales[item.product_name]["revenue"] += Decimal(item.price) * item.quantity

    top_products = sorted(
        [
            TopProductStat(
                product_name=name,
                total_sold=data["total_sold"],
                revenue=data["revenue"],
            )
            for name, data in product_sales.items()
        ],
        key=lambda x: (-x.total_sold, -x.revenue),
    )[:6]

    return AdminDashboardStats(
        total_revenue=total_revenue,
        total_orders=len(orders),
        pending_orders=status_counts["pending"],
        confirmed_orders=status_counts["confirmed"],
        shipping_orders=status_counts["shipping"],
        delivered_orders=status_counts["delivered"],
        cancelled_orders=status_counts["cancelled"],
        total_users=total_users,
        total_products=total_products,
        low_stock_count=len(low_stock_variants),
        low_stock_variants=low_stock_variants,
        revenue_by_day=[
            RevenuePoint(label=k, revenue=v["revenue"], orders=v["orders"])
            for k, v in day_buckets.items()
        ],
        revenue_by_month=[
            RevenuePoint(label=k, revenue=v["revenue"], orders=v["orders"])
            for k, v in month_buckets.items()
        ],
        top_products=top_products,
    )


@router.get("", response_model=list[OrderOut])
def admin_list_orders(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    q: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    query = _base_order_query(db)
    if status_filter:
        query = query.filter(Order.status == status_filter)
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Order.order_code.ilike(like),
                Order.receiver_name.ilike(like),
                Order.receiver_phone.ilike(like),
            )
        )
    orders = query.order_by(Order.created_at.desc()).all()
    return [_serialize_order(o) for o in orders]


@router.get("/{order_id}", response_model=OrderOut)
def get_order_detail(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    order = _base_order_query(db).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng.")
    if current_user.role != "admin" and order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Bạn không có quyền xem đơn hàng này.")
    return _serialize_order(order)


@router.post("/{order_id}/cancel", response_model=OrderOut)
def cancel_my_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    order = _base_order_query(db).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng.")
    if current_user.role != "admin" and order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Bạn không có quyền hủy đơn hàng này.")
    if order.status != "pending":
        raise HTTPException(
            status_code=400,
            detail="Chỉ có thể hủy đơn hàng khi đơn đang ở trạng thái chờ xác nhận (pending).",
        )

    order.status = "cancelled"
    restore_order_stock(db, order)
    for pay in order.payments:
        if pay.status == "pending":
            pay.status = "failed"
        elif pay.status == "paid":
            pay.status = "refunded"
    db.commit()

    refreshed = _base_order_query(db).filter(Order.id == order.id).first()
    return _serialize_order(refreshed)


@router.patch("/{order_id}/status", response_model=OrderOut)
def admin_update_order_status(
    order_id: int,
    payload: OrderStatusUpdateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    order = _base_order_query(db).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng.")

    prev_status = order.status
    next_status = payload.status

    if prev_status != "cancelled" and next_status == "cancelled":
        restore_order_stock(db, order)
        for pay in order.payments:
            if pay.status == "pending":
                pay.status = "failed"
            elif pay.status == "paid":
                pay.status = "refunded"

    if next_status == "delivered":
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        for pay in order.payments:
            if pay.method == "cod" and pay.status == "pending":
                pay.status = "paid"
                pay.paid_at = now

    order.status = next_status
    db.commit()
    refreshed = _base_order_query(db).filter(Order.id == order.id).first()
    return _serialize_order(refreshed)
