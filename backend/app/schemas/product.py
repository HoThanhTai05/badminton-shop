from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.category import BrandOut, CategoryOut


class ProductImageIn(BaseModel):
    image_url: str = Field(min_length=1, max_length=500)
    sort_order: int = Field(default=0, ge=0)


class ProductImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    image_url: str
    sort_order: int


class ProductVariantIn(BaseModel):
    id: Optional[int] = None
    sku: str = Field(min_length=2, max_length=80)
    name: str = Field(min_length=1, max_length=160)
    price: Decimal = Field(gt=0)
    stock: int = Field(default=0, ge=0)
    is_active: bool = True


class ProductVariantUpdate(BaseModel):
    sku: Optional[str] = Field(default=None, min_length=2, max_length=80)
    name: Optional[str] = Field(default=None, min_length=1, max_length=160)
    price: Optional[Decimal] = Field(default=None, gt=0)
    stock: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


class ProductVariantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    sku: str
    name: str
    price: Decimal
    stock: int
    is_active: bool


class ProductCreate(BaseModel):
    category_id: int
    brand_id: int
    name: str = Field(min_length=2, max_length=200)
    slug: str = Field(min_length=2, max_length=220)
    description: Optional[str] = None
    is_active: bool = True
    images: list[ProductImageIn] = Field(default_factory=list)
    variants: list[ProductVariantIn] = Field(min_length=1)


class ProductUpdate(BaseModel):
    category_id: Optional[int] = None
    brand_id: Optional[int] = None
    name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    slug: Optional[str] = Field(default=None, min_length=2, max_length=220)
    description: Optional[str] = None
    is_active: Optional[bool] = None
    images: Optional[list[ProductImageIn]] = None
    variants: Optional[list[ProductVariantIn]] = None


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category_id: int
    brand_id: int
    name: str
    slug: str
    description: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime
    category: Optional[CategoryOut] = None
    brand: Optional[BrandOut] = None
    images: list[ProductImageOut] = Field(default_factory=list)
    variants: list[ProductVariantOut] = Field(default_factory=list)
    # Computed summary fields for convenience on storefront
    min_price: Decimal = Decimal("0")
    max_price: Decimal = Decimal("0")
    total_stock: int = 0
    avg_rating: float = 0.0
    review_count: int = 0
    thumbnail_url: Optional[str] = None


class ProductListResponse(BaseModel):
    items: list[ProductOut]
    total: int
    page: int
    page_size: int
