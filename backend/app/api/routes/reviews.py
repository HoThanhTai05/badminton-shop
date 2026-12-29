from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app.api.deps import get_current_active_user, require_admin
from app.core.database import get_db
from app.models.product import Product
from app.models.review import Review
from app.models.user import User
from app.schemas.review import ReviewAdminOut, ReviewCreate, ReviewModerateRequest, ReviewOut

router = APIRouter(prefix="/reviews", tags=["Product Reviews"])


def _to_review_out(r: Review) -> ReviewOut:
    return ReviewOut(
        id=r.id,
        user_id=r.user_id,
        product_id=r.product_id,
        rating=r.rating,
        comment=r.comment,
        is_hidden=r.is_hidden,
        created_at=r.created_at,
        user_name=(r.user.full_name or r.user.username) if r.user else "Khách hàng",
        user_avatar=r.user.avatar_url if r.user else None,
    )


@router.get("/product/{product_id}", response_model=list[ReviewOut])
def list_product_reviews(product_id: int, db: Session = Depends(get_db)):
    rows = (
        db.query(Review)
        .options(joinedload(Review.user))
        .filter(Review.product_id == product_id, Review.is_hidden.is_(False))
        .order_by(Review.created_at.desc())
        .all()
    )
    return [_to_review_out(r) for r in rows]


@router.post("/product/{product_id}", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
def create_or_update_review(
    product_id: int,
    payload: ReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm.")

    review = Review(
        user_id=current_user.id,
        product_id=product_id,
        rating=payload.rating,
        comment=(payload.comment or "").strip(),
        is_hidden=False,
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    review.user = current_user
    return _to_review_out(review)


# ==========================================
# ADMIN REVIEW MODERATION
# ==========================================

@router.get("/admin", response_model=list[ReviewAdminOut])
def admin_list_reviews(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    rows = (
        db.query(Review)
        .options(joinedload(Review.user), joinedload(Review.product))
        .order_by(Review.created_at.desc())
        .all()
    )
    return [
        ReviewAdminOut(
            id=r.id,
            user_id=r.user_id,
            product_id=r.product_id,
            rating=r.rating,
            comment=r.comment,
            is_hidden=r.is_hidden,
            created_at=r.created_at,
            user_name=(r.user.full_name or r.user.username) if r.user else "Khách hàng",
            user_avatar=r.user.avatar_url if r.user else None,
            user_email=r.user.email if r.user else "",
            product_name=r.product.name if r.product else "",
            product_slug=r.product.slug if r.product else "",
        )
        for r in rows
    ]


@router.patch("/{review_id}/moderate", response_model=ReviewOut)
def admin_moderate_review(
    review_id: int,
    payload: ReviewModerateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    review = (
        db.query(Review)
        .options(joinedload(Review.user))
        .filter(Review.id == review_id)
        .first()
    )
    if not review:
        raise HTTPException(status_code=404, detail="Không tìm thấy đánh giá.")
    review.is_hidden = payload.is_hidden
    db.commit()
    db.refresh(review)
    return _to_review_out(review)


@router.delete("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_review(
    review_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Không tìm thấy đánh giá.")
    db.delete(review)
    db.commit()
    return None
