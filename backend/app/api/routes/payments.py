import logging
from datetime import datetime, timezone
from decimal import Decimal
import stripe
from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Request, status
from sqlalchemy.orm import Session, joinedload
from app.api.deps import get_current_active_user
from app.core.config import settings
from app.core.database import get_db
from app.models.order import Order, Payment
from app.models.user import User
from app.schemas.payment import (
    CheckoutSessionRequest,
    CheckoutSessionResponse,
    VerifySessionRequest,
    VerifySessionResponse,
)
from app.services.email_service import send_order_confirmation_email
from app.services.order_service import create_order_from_cart

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/payments", tags=["Payments (Stripe)"])


def _mark_payment_paid_and_notify(
    db: Session,
    payment: Payment,
    payment_intent_id: str | None,
    background_tasks: BackgroundTasks,
) -> bool:
    """Idempotently mark payment paid, transition order to confirmed, and trigger email."""
    if payment.status == "paid":
        return False

    now = datetime.now(timezone.utc).replace(tzinfo=None)
    payment.status = "paid"
    payment.paid_at = now
    if payment_intent_id:
        payment.stripe_payment_intent_id = payment_intent_id

    order = payment.order
    if order and order.status == "pending":
        order.status = "confirmed"

    db.commit()
    db.refresh(payment)
    if order:
        db.refresh(order)

    user = db.query(User).filter(User.id == order.user_id).first() if order else None
    if user and user.email and order:
        background_tasks.add_task(send_order_confirmation_email, user.email, order, "stripe")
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
            .options(joinedload(Order.items), joinedload(Order.payments))
            .filter(Order.id == payload.order_id, Order.user_id == current_user.id)
            .first()
        )
        if not order:
            raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng.")
        if order.status != "pending":
            raise HTTPException(status_code=400, detail="Đơn hàng này không ở trạng thái chờ thanh toán.")
        payment = next((p for p in order.payments if p.method == "stripe"), None)
        if not payment:
            payment = Payment(
                order_id=order.id,
                method="stripe",
                amount=order.total_amount,
                status="pending",
            )
            db.add(payment)
            db.commit()
            db.refresh(payment)
    else:
        if not (payload.receiver_name and payload.receiver_phone and payload.shipping_address):
            raise HTTPException(
                status_code=400,
                detail="Vui lòng nhập đầy đủ thông tin nhận hàng (tên, số điện thoại, địa chỉ).",
            )
        order, payment = create_order_from_cart(
            db=db,
            user_id=current_user.id,
            receiver_name=payload.receiver_name,
            receiver_phone=payload.receiver_phone,
            shipping_address=payload.shipping_address,
            note=payload.note,
            coupon_code=payload.coupon_code,
            payment_method="stripe",
        )

    # Build Stripe line items: if discount is applied, pass exact net total as a clear summary item
    # or itemized lines when no discount so Stripe total always matches order.total_amount exactly.
    if Decimal(order.discount_amount) > 0:
        summary_desc = ", ".join(
            f"{it.product_name} ({it.variant_name}) x{it.quantity}" for it in order.items
        )[:450]
        line_items = [
            {
                "price_data": {
                    "currency": "vnd",
                    "product_data": {
                        "name": f"Đơn hàng SmashPro {order.order_code}",
                        "description": summary_desc,
                    },
                    "unit_amount": max(int(order.total_amount), 0),
                },
                "quantity": 1,
            }
        ]
    else:
        line_items = [
            {
                "price_data": {
                    "currency": "vnd",
                    "product_data": {
                        "name": f"{it.product_name} — {it.variant_name}",
                    },
                    "unit_amount": int(it.price),
                },
                "quantity": it.quantity,
            }
            for it in order.items
        ]
        if Decimal(order.shipping_fee) > 0:
            line_items.append(
                {
                    "price_data": {
                        "currency": "vnd",
                        "product_data": {"name": "Phí vận chuyển tiêu chuẩn"},
                        "unit_amount": int(order.shipping_fee),
                    },
                    "quantity": 1,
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

    payment.stripe_session_id = session.id
    db.commit()

    return CheckoutSessionResponse(
        checkout_url=session.url,
        session_id=session.id,
        order_id=order.id,
        order_code=order.order_code,
        total_amount=Decimal(order.total_amount),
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

    payment = (
        db.query(Payment)
        .options(joinedload(Payment.order).joinedload(Order.items))
        .filter(Payment.stripe_session_id == payload.session_id)
        .first()
    )
    if not payment or not payment.order or payment.order.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Không tìm thấy giao dịch tương ứng.")

    email_sent = False
    if session.payment_status == "paid":
        email_sent = _mark_payment_paid_and_notify(
            db=db,
            payment=payment,
            payment_intent_id=str(session.payment_intent) if session.payment_intent else None,
            background_tasks=background_tasks,
        )

    return VerifySessionResponse(
        order_status=payment.order.status,
        payment_status=payment.status,
        order_id=payment.order.id,
        order_code=payment.order.order_code,
        total_amount=Decimal(payment.order.total_amount),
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

        payment = (
            db.query(Payment)
            .options(joinedload(Payment.order).joinedload(Order.items))
            .filter(Payment.stripe_session_id == session_id)
            .first()
        )
        if payment:
            _mark_payment_paid_and_notify(
                db=db,
                payment=payment,
                payment_intent_id=str(payment_intent) if payment_intent else None,
                background_tasks=background_tasks,
            )

    return {"received": True}
