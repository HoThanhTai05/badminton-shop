from decimal import Decimal
from typing import Literal, Optional
from pydantic import BaseModel, Field


class ChatHistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatbotRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000)
    history: list[ChatHistoryItem] = Field(default_factory=list)


class ChatbotProductCard(BaseModel):
    id: int
    name: str
    slug: str
    category_name: str
    price: Decimal
    material: str
    color: str
    stock: int
    image_url: str


class ChatbotResponse(BaseModel):
    reply: str
    suggested_products: list[ChatbotProductCard] = Field(default_factory=list)
    mode: Literal["ai", "smart_db"]
    quick_replies: list[str] = Field(default_factory=list)
