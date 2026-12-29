from typing import Optional
from pydantic import BaseModel, EmailStr, Field
from app.schemas.user import UserOut


class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=60)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    full_name: str = Field(default="", max_length=150)
    phone: Optional[str] = Field(default=None, max_length=30)


class LoginRequest(BaseModel):
    identifier: str = Field(min_length=3, description="Username hoặc Email")
    password: str = Field(min_length=1)


class OAuthTokenExchangeRequest(BaseModel):
    token: str = Field(min_length=10)


class VerifyEmailRequest(BaseModel):
    token: str = Field(min_length=10)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=10)
    new_password: str = Field(min_length=6, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class MessageResponse(BaseModel):
    message: str
