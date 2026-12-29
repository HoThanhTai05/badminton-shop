from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.api.deps import require_admin
from app.core.database import get_db
from app.models.category import Brand, Category
from app.models.product import Product
from app.models.user import User
from app.schemas.category import (
    BrandCreate,
    BrandOut,
    BrandUpdate,
    CategoryCreate,
    CategoryOut,
    CategoryUpdate,
)

router = APIRouter(tags=["Categories & Brands"])


# ==========================================
# CATEGORIES
# ==========================================

@router.get("/categories", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    rows = (
        db.query(Category, func.count(Product.id).label("pcount"))
        .outerjoin(Product, (Product.category_id == Category.id) & (Product.is_active.is_(True)))
        .group_by(Category.id)
        .order_by(Category.id.asc())
        .all()
    )
    return [
        CategoryOut(id=c.id, name=c.name, slug=c.slug, product_count=pcount)
        for c, pcount in rows
    ]


@router.post("/categories", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    if db.query(Category).filter(Category.slug == payload.slug.strip()).first():
        raise HTTPException(status_code=400, detail="Slug danh mục đã tồn tại.")
    cat = Category(name=payload.name.strip(), slug=payload.slug.strip())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return CategoryOut(id=cat.id, name=cat.name, slug=cat.slug, product_count=0)


@router.put("/categories/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    payload: CategoryUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Không tìm thấy danh mục.")
    if payload.slug and payload.slug != cat.slug:
        if db.query(Category).filter(Category.slug == payload.slug).first():
            raise HTTPException(status_code=400, detail="Slug danh mục đã tồn tại.")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(cat, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    db.refresh(cat)
    pcount = db.query(Product).filter(Product.category_id == cat.id, Product.is_active.is_(True)).count()
    return CategoryOut(id=cat.id, name=cat.name, slug=cat.slug, product_count=pcount)


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Không tìm thấy danh mục.")
    if db.query(Product).filter(Product.category_id == category_id).first():
        raise HTTPException(
            status_code=400,
            detail="Không thể xóa danh mục đang có sản phẩm. Hãy chuyển sản phẩm sang danh mục khác trước.",
        )
    db.delete(cat)
    db.commit()
    return None


# ==========================================
# BRANDS
# ==========================================

@router.get("/brands", response_model=list[BrandOut])
def list_brands(db: Session = Depends(get_db)):
    rows = (
        db.query(Brand, func.count(Product.id).label("pcount"))
        .outerjoin(Product, (Product.brand_id == Brand.id) & (Product.is_active.is_(True)))
        .group_by(Brand.id)
        .order_by(Brand.id.asc())
        .all()
    )
    return [
        BrandOut(id=b.id, name=b.name, logo_url=b.logo_url, product_count=pcount)
        for b, pcount in rows
    ]


@router.post("/brands", response_model=BrandOut, status_code=status.HTTP_201_CREATED)
def create_brand(
    payload: BrandCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    if db.query(Brand).filter(Brand.name == payload.name.strip()).first():
        raise HTTPException(status_code=400, detail="Tên thương hiệu đã tồn tại.")
    brand = Brand(name=payload.name.strip(), logo_url=payload.logo_url)
    db.add(brand)
    db.commit()
    db.refresh(brand)
    return BrandOut(id=brand.id, name=brand.name, logo_url=brand.logo_url, product_count=0)


@router.put("/brands/{brand_id}", response_model=BrandOut)
def update_brand(
    brand_id: int,
    payload: BrandUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    brand = db.query(Brand).filter(Brand.id == brand_id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Không tìm thấy thương hiệu.")
    if payload.name and payload.name.strip() != brand.name:
        if db.query(Brand).filter(Brand.name == payload.name.strip()).first():
            raise HTTPException(status_code=400, detail="Tên thương hiệu đã tồn tại.")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(brand, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    db.refresh(brand)
    pcount = db.query(Product).filter(Product.brand_id == brand.id, Product.is_active.is_(True)).count()
    return BrandOut(id=brand.id, name=brand.name, logo_url=brand.logo_url, product_count=pcount)


@router.delete("/brands/{brand_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_brand(
    brand_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    brand = db.query(Brand).filter(Brand.id == brand_id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Không tìm thấy thương hiệu.")
    if db.query(Product).filter(Product.brand_id == brand_id).first():
        raise HTTPException(
            status_code=400,
            detail="Không thể xóa thương hiệu đang có sản phẩm.",
        )
    db.delete(brand)
    db.commit()
    return None
