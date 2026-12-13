from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.category import CategoryOut


class ProductBase(BaseModel):
    category_id: int
    name: str = Field(..., min_length=2, max_length=180)
    slug: str = Field(..., min_length=2, max_length=200)
    description: str = ""
    material: str = Field(default="Da bò thật nguyên tấm", max_length=120)
    color: str = Field(default="Đen nhám", max_length=80)
    price: Decimal = Field(..., ge=0)
    original_price: Optional[Decimal] = Field(default=None, ge=0)
    stock: int = Field(default=0, ge=0)
    image_url: str
    gallery_urls: Optional[list[str]] = Field(default_factory=list)
    is_featured: bool = False
    is_active: bool = True


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    category_id: Optional[int] = None
    name: Optional[str] = Field(default=None, min_length=2, max_length=180)
    slug: Optional[str] = Field(default=None, min_length=2, max_length=200)
    description: Optional[str] = None
    material: Optional[str] = Field(default=None, max_length=120)
    color: Optional[str] = Field(default=None, max_length=80)
    price: Optional[Decimal] = Field(default=None, ge=0)
    original_price: Optional[Decimal] = Field(default=None, ge=0)
    stock: Optional[int] = Field(default=None, ge=0)
    image_url: Optional[str] = None
    gallery_urls: Optional[list[str]] = None
    is_featured: Optional[bool] = None
    is_active: Optional[bool] = None


class ProductOut(ProductBase):
    id: int
    created_at: datetime
    updated_at: datetime
    category: Optional[CategoryOut] = None

    model_config = ConfigDict(from_attributes=True)


class ProductListOut(BaseModel):
    total: int
    page: int
    page_size: int
    items: list[ProductOut]
