from typing import Optional
from pydantic import BaseModel, EmailStr, Field
from app.schemas.user import UserOut


class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=80)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    full_name: str = Field(default="", max_length=120)
    phone: Optional[str] = Field(default=None, max_length=30)


class LoginRequest(BaseModel):
    identifier: str = Field(..., description="Username hoặc Email")
    password: str = Field(..., min_length=1)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class OAuthTokenExchangeRequest(BaseModel):
    token: str = Field(..., description="Google id_token/access_token hoặc Facebook access_token")
