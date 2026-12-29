from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class ReviewCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: Optional[str] = Field(default="", max_length=2000)


class ReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    product_id: int
    rating: int
    comment: Optional[str] = None
    is_hidden: bool
    created_at: datetime
    user_name: str = ""
    user_avatar: Optional[str] = None


class ReviewAdminOut(ReviewOut):
    product_name: str = ""
    product_slug: str = ""
    user_email: str = ""


class ReviewModerateRequest(BaseModel):
    is_hidden: bool
