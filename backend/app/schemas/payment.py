from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, Field


class CheckoutSessionRequest(BaseModel):
    order_id: Optional[int] = Field(
        default=None,
        description="ID đơn hàng đã tạo trước đó. Nếu để trống, backend sẽ tự tạo đơn từ giỏ hàng hiện tại.",
    )
    shipping_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    shipping_phone: Optional[str] = Field(default=None, min_length=8, max_length=30)
    shipping_address: Optional[str] = Field(default=None, min_length=5)
    note: Optional[str] = None


class CheckoutSessionResponse(BaseModel):
    checkout_url: str
    session_id: str
    order_id: int
    order_code: str
    total_amount: Decimal


class VerifySessionRequest(BaseModel):
    session_id: str = Field(..., min_length=5)


class VerifySessionResponse(BaseModel):
    status: str
    order_id: int
    order_code: str
    total_amount: Decimal
    email_sent: bool
