from datetime import datetime
from decimal import Decimal
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


OrderStatus = Literal["Pending", "Paid", "Shipping", "Completed", "Cancelled"]


class OrderCreate(BaseModel):
    shipping_name: str = Field(..., min_length=2, max_length=120)
    shipping_phone: str = Field(..., min_length=8, max_length=30)
    shipping_address: str = Field(..., min_length=5)
    note: Optional[str] = None


class OrderStatusUpdate(BaseModel):
    status: OrderStatus


class OrderItemOut(BaseModel):
    id: int
    product_id: Optional[int]
    product_name: str
    product_image: Optional[str]
    unit_price: Decimal
    quantity: int
    subtotal: Decimal

    model_config = ConfigDict(from_attributes=True)


class OrderOut(BaseModel):
    id: int
    order_code: str
    user_id: int
    status: OrderStatus
    total_amount: Decimal
    shipping_name: str
    shipping_phone: str
    shipping_address: str
    note: Optional[str]
    stripe_session_id: Optional[str]
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemOut] = []

    model_config = ConfigDict(from_attributes=True)


class DashboardStatsOut(BaseModel):
    total_revenue: Decimal
    total_orders: int
    total_users: int
    total_products: int
    orders_by_status: dict[str, int]
