from datetime import datetime
from decimal import Decimal
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


class ChatHistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatbotRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    session_id: Optional[str] = Field(default=None, max_length=120)
    history: list[ChatHistoryItem] = Field(default_factory=list)


class ChatbotProductCard(BaseModel):
    id: int
    name: str
    slug: str
    category_name: str
    brand_name: str
    min_price: Decimal
    total_stock: int
    image_url: Optional[str] = None
    sample_variant: Optional[str] = None


class ChatbotMessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sender: str
    content: str
    created_at: datetime


class ChatbotResponse(BaseModel):
    session_id: str
    reply: str
    suggested_products: list[ChatbotProductCard] = Field(default_factory=list)
    mode: Literal["ai", "smart_db"] = "smart_db"
    quick_replies: list[str] = Field(default_factory=list)
