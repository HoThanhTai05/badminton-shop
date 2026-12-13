from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.product import ProductOut


class CartItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(default=1, ge=1, le=99)


class CartItemUpdate(BaseModel):
    quantity: int = Field(..., ge=1, le=99)


class CartItemOut(BaseModel):
    id: int
    product_id: int
    quantity: int
    subtotal: Decimal
    product: ProductOut

    model_config = ConfigDict(from_attributes=True)


class CartSummaryOut(BaseModel):
    items: list[CartItemOut]
    total_items: int
    total_amount: Decimal
