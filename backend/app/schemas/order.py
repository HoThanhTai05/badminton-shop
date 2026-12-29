from datetime import datetime
from decimal import Decimal
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


class OrderCreateRequest(BaseModel):
    receiver_name: str = Field(min_length=2, max_length=150)
    receiver_phone: str = Field(min_length=8, max_length=30)
    shipping_address: str = Field(min_length=5, max_length=350)
    note: Optional[str] = Field(default=None, max_length=500)
    coupon_code: Optional[str] = Field(default=None, max_length=50)
    payment_method: Literal["cod", "stripe"] = "cod"


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    variant_id: int
    product_name: str
    variant_name: str
    price: Decimal
    quantity: int
    subtotal: Decimal = Decimal("0")


class PaymentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    order_id: int
    method: str
    amount: Decimal
    status: str
    stripe_session_id: Optional[str] = None
    stripe_payment_intent_id: Optional[str] = None
    paid_at: Optional[datetime] = None
    created_at: datetime


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    order_code: str
    user_id: int
    receiver_name: str
    receiver_phone: str
    shipping_address: str
    note: Optional[str] = None
    shipping_fee: Decimal
    discount_amount: Decimal
    total_amount: Decimal
    status: str
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemOut] = Field(default_factory=list)
    payments: list[PaymentOut] = Field(default_factory=list)
    user_email: Optional[str] = None


class OrderStatusUpdateRequest(BaseModel):
    status: Literal["pending", "confirmed", "shipping", "delivered", "cancelled"]


class RevenuePoint(BaseModel):
    label: str
    revenue: Decimal
    orders: int


class TopProductStat(BaseModel):
    product_name: str
    total_sold: int
    revenue: Decimal


class LowStockVariantOut(BaseModel):
    variant_id: int
    product_id: int
    product_name: str
    product_slug: str
    brand_name: str
    sku: str
    variant_name: str
    price: Decimal
    stock: int


class AdminDashboardStats(BaseModel):
    total_revenue: Decimal
    total_orders: int
    pending_orders: int
    confirmed_orders: int
    shipping_orders: int
    delivered_orders: int
    cancelled_orders: int
    total_users: int
    total_products: int
    low_stock_count: int
    low_stock_variants: list[LowStockVariantOut]
    revenue_by_day: list[RevenuePoint]
    revenue_by_month: list[RevenuePoint]
    top_products: list[TopProductStat]
