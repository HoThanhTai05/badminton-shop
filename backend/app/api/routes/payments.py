import logging
import secrets
from datetime import datetime, timezone
from decimal import Decimal
import stripe
from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Request, status
from sqlalchemy.orm import Session, joinedload
from app.api.deps import get_current_active_user
from app.core.config import settings
from app.core.database import get_db
from app.models.cart import CartItem
from app.models.order import Order, OrderItem
from app.models.user import User
from app.schemas.payment import (
    CheckoutSessionRequest,
    CheckoutSessionResponse,
    VerifySessionRequest,
    VerifySessionResponse,
)
from app.services.email_service import send_order_confirmation_email

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/payments", tags=["Payments (Stripe)"])


def _generate_order_code() -> str:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d")
    return f"AN-{stamp}-{secrets.token_hex(3).upper()}"


def _mark_order_paid_and_notify(
    db: Session,
    order: Order,
    payment_intent_id: str | None,
    background_tasks: BackgroundTasks,
) -> bool:
    """Idempotently transition Pending -> Paid and trigger Mailtrap confirmation email once."""
    if order.status == "Paid":
        return False

    order.status = "Paid"
    if payment_intent_id:
        order.stripe_payment_intent_id = payment_intent_id
    db.commit()
    db.refresh(order)

    user = db.query(User).filter(User.id == order.user_id).first()
    if user and user.email:
        background_tasks.add_task(send_order_confirmation_email, user.email, order)
        return True
    return False


@router.post("/create-checkout-session", response_model=CheckoutSessionResponse)
def create_stripe_checkout_session(
    payload: CheckoutSessionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    if not settings.STRIPE_SECRET_KEY:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Chưa cấu hình STRIPE_SECRET_KEY (Test Mode) trong file .env.",
        )

    stripe.api_key = settings.STRIPE_SECRET_KEY

    if payload.order_id is not None:
        order = (
            db.query(Order)
            .options(joinedload(Order.items))
            .filter(Order.id == payload.order_id, Order.user_id == current_user.id)
            .first()
        )
        if not order:
            raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng.")
        if order.status != "Pending":
            raise HTTPException(status_code=400, detail="Đơn hàng này không ở trạng thái chờ thanh toán.")
    else:
        if not (payload.shipping_name and payload.shipping_phone and payload.shipping_address):
            raise HTTPException(
                status_code=400,
                detail="Vui lòng nhập đầy đủ thông tin giao hàng (tên, số điện thoại, địa chỉ).",
            )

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
                raise HTTPException(status_code=400, detail="Có sản phẩm không còn khả dụng.")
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
        order = (
            db.query(Order)
            .options(joinedload(Order.items))
            .filter(Order.id == order.id)
            .first()
        )

    line_items = []
    for item in order.items:
        product_data = {"name": item.product_name}
        if item.product_image and item.product_image.startswith("http"):
            product_data["images"] = [item.product_image]

        # VND is a zero-decimal currency in Stripe
        line_items.append(
            {
                "price_data": {
                    "currency": "vnd",
                    "product_data": product_data,
                    "unit_amount": int(item.unit_price),
                },
                "quantity": item.quantity,
            }
        )

    try:
        session = stripe.checkout.Session.create(
            mode="payment",
            payment_method_types=["card"],
            customer_email=current_user.email,
            line_items=line_items,
            metadata={"order_id": str(order.id), "order_code": order.order_code},
            success_url=(
                f"{settings.FRONTEND_URL}/payment/success"
                f"?session_id={{CHECKOUT_SESSION_ID}}&order_id={order.id}"
            ),
            cancel_url=f"{settings.FRONTEND_URL}/payment/cancel?order_id={order.id}",
        )
    except stripe.StripeError as exc:
        logger.error("[STRIPE] Lỗi tạo Checkout Session: %s", exc)
        raise HTTPException(
            status_code=502,
            detail=f"Không thể khởi tạo phiên thanh toán Stripe: {exc.user_message or str(exc)}",
        )

    order.stripe_session_id = session.id
    db.commit()

    return CheckoutSessionResponse(
        checkout_url=session.url,
        session_id=session.id,
        order_id=order.id,
        order_code=order.order_code,
        total_amount=order.total_amount,
    )


@router.post("/verify-session", response_model=VerifySessionResponse)
def verify_stripe_session(
    payload: VerifySessionRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    if not settings.STRIPE_SECRET_KEY:
        raise HTTPException(status_code=500, detail="Chưa cấu hình STRIPE_SECRET_KEY.")

    stripe.api_key = settings.STRIPE_SECRET_KEY

    try:
        session = stripe.checkout.Session.retrieve(payload.session_id)
    except stripe.StripeError as exc:
        raise HTTPException(status_code=400, detail=f"Session Stripe không hợp lệ: {exc}")

    order = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(
            Order.stripe_session_id == payload.session_id,
            Order.user_id == current_user.id,
        )
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng tương ứng.")

    email_sent = False
    if session.payment_status == "paid":
        email_sent = _mark_order_paid_and_notify(
            db=db,
            order=order,
            payment_intent_id=str(session.payment_intent) if session.payment_intent else None,
            background_tasks=background_tasks,
        )

    return VerifySessionResponse(
        status=order.status,
        order_id=order.id,
        order_code=order.order_code,
        total_amount=order.total_amount,
        email_sent=email_sent,
    )


@router.post("/webhook", status_code=status.HTTP_200_OK)
async def stripe_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    stripe_signature: str | None = Header(default=None, alias="Stripe-Signature"),
    db: Session = Depends(get_db),
):
    payload_bytes = await request.body()

    if settings.STRIPE_WEBHOOK_SECRET and stripe_signature:
        try:
            event = stripe.Webhook.construct_event(
                payload_bytes, stripe_signature, settings.STRIPE_WEBHOOK_SECRET
            )
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Webhook signature không hợp lệ: {exc}")
    else:
        event = await request.json()

    if event.get("type") == "checkout.session.completed":
        session_obj = event["data"]["object"]
        session_id = session_obj.get("id")
        payment_intent = session_obj.get("payment_intent")

        order = (
            db.query(Order)
            .options(joinedload(Order.items))
            .filter(Order.stripe_session_id == session_id)
            .first()
        )
        if order:
            _mark_order_paid_and_notify(
                db=db,
                order=order,
                payment_intent_id=str(payment_intent) if payment_intent else None,
                background_tasks=background_tasks,
            )

    return {"received": True}
