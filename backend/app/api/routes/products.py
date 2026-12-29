import shutil
import uuid
from decimal import Decimal
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload
from app.api.deps import require_admin
from app.core.database import get_db
from app.models.category import Brand, Category
from app.models.order import OrderItem
from app.models.product import Product, ProductImage, ProductVariant
from app.models.user import User
from app.schemas.category import BrandOut, CategoryOut
from app.schemas.product import (
    ProductCreate,
    ProductImageOut,
    ProductListResponse,
    ProductOut,
    ProductUpdate,
    ProductVariantIn,
    ProductVariantOut,
    ProductVariantUpdate,
)

router = APIRouter(prefix="/products", tags=["Products"])
UPLOAD_DIR = Path("uploads/products")


def _serialize_product(p: Product) -> ProductOut:
    active_variants = [v for v in p.variants if v.is_active]
    price_source = active_variants if active_variants else list(p.variants)
    min_price = min((Decimal(v.price) for v in price_source), default=Decimal("0"))
    max_price = max((Decimal(v.price) for v in price_source), default=Decimal("0"))
    total_stock = sum(v.stock for v in active_variants)

    visible_reviews = [r for r in p.reviews if not r.is_hidden]
    review_count = len(visible_reviews)
    avg_rating = (
        round(sum(r.rating for r in visible_reviews) / review_count, 1)
        if review_count > 0
        else 0.0
    )

    sorted_images = sorted(p.images, key=lambda img: (img.sort_order, img.id))
    thumbnail_url = sorted_images[0].image_url if sorted_images else None

    return ProductOut(
        id=p.id,
        category_id=p.category_id,
        brand_id=p.brand_id,
        name=p.name,
        slug=p.slug,
        description=p.description,
        is_active=p.is_active,
        created_at=p.created_at,
        updated_at=p.updated_at,
        category=CategoryOut(
            id=p.category.id, name=p.category.name, slug=p.category.slug
        ) if p.category else None,
        brand=BrandOut(
            id=p.brand.id, name=p.brand.name, logo_url=p.brand.logo_url
        ) if p.brand else None,
        images=[ProductImageOut.model_validate(img) for img in sorted_images],
        variants=[ProductVariantOut.model_validate(v) for v in p.variants],
        min_price=min_price,
        max_price=max_price,
        total_stock=total_stock,
        avg_rating=avg_rating,
        review_count=review_count,
        thumbnail_url=thumbnail_url,
    )


def _base_product_query(db: Session):
    return db.query(Product).options(
        joinedload(Product.category),
        joinedload(Product.brand),
        joinedload(Product.images),
        joinedload(Product.variants),
        joinedload(Product.reviews),
    )


@router.get("", response_model=ProductListResponse)
def list_products(
    q: Optional[str] = Query(default=None),
    category_slug: Optional[str] = Query(default=None),
    category_id: Optional[int] = Query(default=None),
    brand_id: Optional[int] = Query(default=None),
    brand_name: Optional[str] = Query(default=None),
    min_price: Optional[Decimal] = Query(default=None),
    max_price: Optional[Decimal] = Query(default=None),
    sort: str = Query(default="newest"),
    include_inactive: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=24, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = _base_product_query(db)
    if not include_inactive:
        query = query.filter(Product.is_active.is_(True))

    if category_slug:
        query = query.join(Product.category).filter(Category.slug == category_slug)
    if category_id is not None:
        query = query.filter(Product.category_id == category_id)
    if brand_id is not None:
        query = query.filter(Product.brand_id == brand_id)
    if brand_name:
        query = query.join(Product.brand).filter(Brand.name.ilike(f"%{brand_name.strip()}%"))
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Product.name.ilike(like),
                Product.description.ilike(like),
                Product.slug.ilike(like),
            )
        )

    all_products = query.all()
    serialized = [_serialize_product(p) for p in all_products]

    # Filter by price range using min/max variant price
    if min_price is not None:
        serialized = [p for p in serialized if p.max_price >= min_price]
    if max_price is not None:
        serialized = [p for p in serialized if p.min_price <= max_price]

    # Sorting
    if sort == "price_asc":
        serialized.sort(key=lambda p: (p.min_price, p.id))
    elif sort == "price_desc":
        serialized.sort(key=lambda p: (-p.min_price, p.id))
    elif sort == "rating":
        serialized.sort(key=lambda p: (-p.avg_rating, -p.review_count, -p.id))
    elif sort == "name_asc":
        serialized.sort(key=lambda p: p.name.lower())
    else:
        serialized.sort(key=lambda p: p.created_at, reverse=True)

    total = len(serialized)
    start = (page - 1) * page_size
    end = start + page_size

    return ProductListResponse(
        items=serialized[start:end],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/slug/{slug}", response_model=ProductOut)
def get_product_by_slug(slug: str, db: Session = Depends(get_db)):
    product = _base_product_query(db).filter(Product.slug == slug).first()
    if not product:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm.")
    return _serialize_product(product)


@router.get("/{product_id}", response_model=ProductOut)
def get_product_by_id(product_id: int, db: Session = Depends(get_db)):
    product = _base_product_query(db).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm.")
    return _serialize_product(product)


@router.post("/upload")
def upload_product_image(
    file: UploadFile = File(...),
    _: User = Depends(require_admin),
):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        raise HTTPException(status_code=400, detail="Chỉ hỗ trợ file ảnh JPG, PNG, WEBP, GIF.")
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    dest = UPLOAD_DIR / filename
    with dest.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    return {"image_url": f"/uploads/products/{filename}"}


@router.post("", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    if not db.query(Category).filter(Category.id == payload.category_id).first():
        raise HTTPException(status_code=400, detail="Danh mục không tồn tại.")
    if not db.query(Brand).filter(Brand.id == payload.brand_id).first():
        raise HTTPException(status_code=400, detail="Thương hiệu không tồn tại.")
    if db.query(Product).filter(Product.slug == payload.slug.strip()).first():
        raise HTTPException(status_code=400, detail="Slug sản phẩm đã tồn tại.")

    skus = [v.sku.strip().upper() for v in payload.variants]
    if len(skus) != len(set(skus)):
        raise HTTPException(status_code=400, detail="Mã SKU giữa các biến thể không được trùng nhau.")
    if db.query(ProductVariant).filter(ProductVariant.sku.in_(skus)).first():
        raise HTTPException(status_code=400, detail="Một hoặc nhiều mã SKU đã tồn tại trong hệ thống.")

    product = Product(
        category_id=payload.category_id,
        brand_id=payload.brand_id,
        name=payload.name.strip(),
        slug=payload.slug.strip(),
        description=payload.description,
        is_active=payload.is_active,
        images=[
            ProductImage(image_url=img.image_url.strip(), sort_order=img.sort_order)
            for img in payload.images
        ],
        variants=[
            ProductVariant(
                sku=v.sku.strip().upper(),
                name=v.name.strip(),
                price=v.price,
                stock=v.stock,
                is_active=v.is_active,
            )
            for v in payload.variants
        ],
    )
    db.add(product)
    db.commit()

    created = _base_product_query(db).filter(Product.id == product.id).first()
    return _serialize_product(created)


@router.put("/{product_id}", response_model=ProductOut)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    product = _base_product_query(db).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm.")

    if payload.slug and payload.slug.strip() != product.slug:
        if db.query(Product).filter(Product.slug == payload.slug.strip()).first():
            raise HTTPException(status_code=400, detail="Slug sản phẩm đã tồn tại.")

    for field in ("category_id", "brand_id", "name", "slug", "description", "is_active"):
        val = getattr(payload, field)
        if val is not None:
            setattr(product, field, val.strip() if isinstance(val, str) and field != "description" else val)

    # Replace images list (with sort_order) if provided
    if payload.images is not None:
        db.query(ProductImage).filter(ProductImage.product_id == product.id).delete()
        for idx, img in enumerate(payload.images):
            db.add(
                ProductImage(
                    product_id=product.id,
                    image_url=img.image_url.strip(),
                    sort_order=img.sort_order if img.sort_order is not None else idx,
                )
            )

    # Upsert variants safely (preserving variants referenced by existing orders)
    if payload.variants is not None:
        existing_map = {v.id: v for v in product.variants}
        keep_ids: set[int] = set()

        for v_in in payload.variants:
            sku_clean = v_in.sku.strip().upper()
            if v_in.id and v_in.id in existing_map:
                v_obj = existing_map[v_in.id]
                if sku_clean != v_obj.sku:
                    conflict = (
                        db.query(ProductVariant)
                        .filter(ProductVariant.sku == sku_clean, ProductVariant.id != v_obj.id)
                        .first()
                    )
                    if conflict:
                        raise HTTPException(status_code=400, detail=f"Mã SKU {sku_clean} đã tồn tại.")
                v_obj.sku = sku_clean
                v_obj.name = v_in.name.strip()
                v_obj.price = v_in.price
                v_obj.stock = v_in.stock
                v_obj.is_active = v_in.is_active
                keep_ids.add(v_obj.id)
            else:
                if db.query(ProductVariant).filter(ProductVariant.sku == sku_clean).first():
                    raise HTTPException(status_code=400, detail=f"Mã SKU {sku_clean} đã tồn tại.")
                new_v = ProductVariant(
                    product_id=product.id,
                    sku=sku_clean,
                    name=v_in.name.strip(),
                    price=v_in.price,
                    stock=v_in.stock,
                    is_active=v_in.is_active,
                )
                db.add(new_v)

        for vid, v_obj in existing_map.items():
            if vid not in keep_ids:
                has_orders = db.query(OrderItem).filter(OrderItem.variant_id == vid).first()
                if has_orders:
                    v_obj.is_active = False
                    v_obj.stock = 0
                else:
                    db.delete(v_obj)

    db.commit()
    updated = _base_product_query(db).filter(Product.id == product_id).first()
    return _serialize_product(updated)


@router.post("/{product_id}/variants", response_model=ProductVariantOut, status_code=status.HTTP_201_CREATED)
def add_product_variant(
    product_id: int,
    payload: ProductVariantIn,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm.")
    sku_clean = payload.sku.strip().upper()
    if db.query(ProductVariant).filter(ProductVariant.sku == sku_clean).first():
        raise HTTPException(status_code=400, detail=f"Mã SKU {sku_clean} đã tồn tại.")
    variant = ProductVariant(
        product_id=product.id,
        sku=sku_clean,
        name=payload.name.strip(),
        price=payload.price,
        stock=payload.stock,
        is_active=payload.is_active,
    )
    db.add(variant)
    db.commit()
    db.refresh(variant)
    return variant


@router.patch("/variants/{variant_id}", response_model=ProductVariantOut)
def update_variant(
    variant_id: int,
    payload: ProductVariantUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    variant = db.query(ProductVariant).filter(ProductVariant.id == variant_id).first()
    if not variant:
        raise HTTPException(status_code=404, detail="Không tìm thấy biến thể sản phẩm.")
    updates = payload.model_dump(exclude_unset=True)
    if "sku" in updates and updates["sku"]:
        sku_clean = updates["sku"].strip().upper()
        if sku_clean != variant.sku and db.query(ProductVariant).filter(ProductVariant.sku == sku_clean).first():
            raise HTTPException(status_code=400, detail=f"Mã SKU {sku_clean} đã tồn tại.")
        updates["sku"] = sku_clean
    for field, value in updates.items():
        setattr(variant, field, value)
    db.commit()
    db.refresh(variant)
    return variant


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    product = (
        db.query(Product)
        .options(joinedload(Product.variants))
        .filter(Product.id == product_id)
        .first()
    )
    if not product:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm.")

    variant_ids = [v.id for v in product.variants]
    has_orders = (
        bool(variant_ids)
        and db.query(OrderItem).filter(OrderItem.variant_id.in_(variant_ids)).first() is not None
    )
    if has_orders:
        # Soft-deactivate to keep historical order integrity
        product.is_active = False
        for v in product.variants:
            v.is_active = False
        db.commit()
        return None

    db.delete(product)
    db.commit()
    return None
