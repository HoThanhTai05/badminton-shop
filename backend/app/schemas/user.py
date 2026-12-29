from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: str
    full_name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    avatar_url: Optional[str] = None
    role: str
    status: str
    email_verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=30)
    address: Optional[str] = Field(default=None, max_length=300)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=6, max_length=128)


class AdminUserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=60)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    full_name: Optional[str] = Field(default="", max_length=150)
    phone: Optional[str] = Field(default=None, max_length=30)
    address: Optional[str] = Field(default=None, max_length=300)
    role: Literal["customer", "admin"] = "customer"
    status: Literal["active", "locked"] = "active"


class AdminUserUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=30)
    address: Optional[str] = Field(default=None, max_length=300)
    role: Optional[Literal["customer", "admin"]] = None
    status: Optional[Literal["active", "locked"]] = None
    password: Optional[str] = Field(default=None, min_length=6, max_length=128)


class UserAddressCreate(BaseModel):
    receiver_name: str = Field(min_length=2, max_length=150)
    receiver_phone: str = Field(min_length=8, max_length=30)
    shipping_address: str = Field(min_length=5, max_length=350)
    is_default: bool = False


class UserAddressUpdate(BaseModel):
    receiver_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    receiver_phone: Optional[str] = Field(default=None, min_length=8, max_length=30)
    shipping_address: Optional[str] = Field(default=None, min_length=5, max_length=350)
    is_default: Optional[bool] = None


class UserAddressOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    receiver_name: str
    receiver_phone: str
    shipping_address: str
    is_default: bool
    created_at: datetime
