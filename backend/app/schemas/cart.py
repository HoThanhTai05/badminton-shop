from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class CartAddRequest(BaseModel):
    variant_id: int
    quantity: int = Field(default=1, ge=1, le=99)


class CartUpdateRequest(BaseModel):
    quantity: int = Field(ge=1, le=99)


class CartItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    variant_id: int
    product_id: int
    product_name: str
    product_slug: str
    brand_name: Optional[str] = None
    variant_name: str
    sku: str
    price: Decimal
    stock: int
    quantity: int
    subtotal: Decimal
    image_url: Optional[str] = None
    created_at: datetime


class CartSummaryOut(BaseModel):
    items: list[CartItemOut]
    total_items: int
    total_amount: Decimal
