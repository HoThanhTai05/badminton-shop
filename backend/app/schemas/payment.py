from decimal import Decimal
from typing import Optional
from pydantic import BaseModel


class CheckoutSessionRequest(BaseModel):
    order_id: Optional[int] = None
    receiver_name: Optional[str] = None
    receiver_phone: Optional[str] = None
    shipping_address: Optional[str] = None
    note: Optional[str] = None
    coupon_code: Optional[str] = None


class CheckoutSessionResponse(BaseModel):
    checkout_url: str
    session_id: str
    order_id: int
    order_code: str
    total_amount: Decimal


class VerifySessionRequest(BaseModel):
    session_id: str


class VerifySessionResponse(BaseModel):
    order_status: str
    payment_status: str
    order_id: int
    order_code: str
    total_amount: Decimal
    email_sent: bool = False
