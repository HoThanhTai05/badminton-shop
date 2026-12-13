import re
import secrets
from urllib.parse import urlencode
import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from fastapi.responses import RedirectResponse
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.core.security import create_access_token, get_password_hash, verify_password
from app.models.user import User
from app.schemas.auth import (
    LoginRequest,
    OAuthTokenExchangeRequest,
    RegisterRequest,
    TokenResponse,
)
from app.services.email_service import send_welcome_email

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _generate_unique_username(db: Session, base: str) -> str:
    clean = re.sub(r"[^a-zA-Z0-9_]", "", base.lower())[:24] or "member"
    candidate = clean
    while db.query(User).filter(User.username == candidate).first():
        candidate = f"{clean}_{secrets.token_hex(2)}"
    return candidate


def _upsert_oauth_user(
    db: Session,
    background_tasks: BackgroundTasks,
    provider: str,
    oauth_id: str,
    email: str,
    full_name: str,
    avatar_url: str | None = None,
) -> User:
    user = (
        db.query(User)
        .filter(User.auth_provider == provider, User.oauth_id == oauth_id)
        .first()
    )
    if not user and email:
        user = db.query(User).filter(User.email == email).first()

    if user:
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Tài khoản của bạn hiện đang bị khóa.",
            )
        if not user.oauth_id:
            user.oauth_id = oauth_id
        if avatar_url and not user.avatar_url:
            user.avatar_url = avatar_url
        db.commit()
        db.refresh(user)
        return user

    # Auto-create new user in MySQL on first social login
    fallback_email = email or f"{provider}_{oauth_id}@social.ateliernoir.vn"
    base_name = fallback_email.split("@")[0] if email else f"{provider}_{oauth_id[:8]}"
    new_user = User(
        username=_generate_unique_username(db, base_name),
        email=fallback_email,
        hashed_password=None,
        full_name=full_name or "Thành viên Atelier Noir",
        avatar_url=avatar_url,
        role="user",
        is_active=True,
        auth_provider=provider,
        oauth_id=oauth_id,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    if email:
        background_tasks.add_task(send_welcome_email, new_user.email, new_user.full_name)
    return new_user


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    exists = (
        db.query(User)
        .filter(or_(User.username == payload.username, User.email == payload.email))
        .first()
    )
    if exists:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tên đăng nhập hoặc email đã được sử dụng.",
        )

    user = User(
        username=payload.username.strip(),
        email=payload.email.lower().strip(),
        hashed_password=get_password_hash(payload.password),
        full_name=payload.full_name.strip() or payload.username.strip(),
        phone=payload.phone,
        role="user",
        is_active=True,
        auth_provider="local",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    background_tasks.add_task(send_welcome_email, user.email, user.full_name)
    token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=token, user=user)


@router.post("/login", response_model=TokenResponse)
def login_json(payload: LoginRequest, db: Session = Depends(get_db)):
    ident = payload.identifier.strip()
    user = (
        db.query(User)
        .filter(or_(User.username == ident, User.email == ident.lower()))
        .first()
    )
    if not user or not user.hashed_password or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Thông tin đăng nhập không chính xác.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tài khoản của bạn hiện đang bị khóa.",
        )

    token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=token, user=user)


@router.post("/token", response_model=TokenResponse)
def login_swagger_form(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """OAuth2 password form endpoint for Swagger UI 'Authorize' button."""
    return login_json(
        LoginRequest(identifier=form_data.username, password=form_data.password),
        db=db,
    )


# ==========================================
# GOOGLE OAUTH2 (Redirect + Token Exchange)
# ==========================================

@router.get("/google/login")
def google_oauth_login():
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=500, detail="Chưa cấu hình GOOGLE_CLIENT_ID trong .env.")
    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": f"{settings.BACKEND_URL}/api/auth/google/callback",
        "response_type": "code",
        "scope": "openid email profile",
        "access_type": "offline",
        "prompt": "select_account",
    }
    return RedirectResponse(f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode(params)}")


@router.get("/google/callback")
async def google_oauth_callback(
    background_tasks: BackgroundTasks,
    code: str = Query(...),
    db: Session = Depends(get_db),
):
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        raise HTTPException(status_code=500, detail="Thiếu cấu hình Google OAuth2 trong .env.")

    async with httpx.AsyncClient(timeout=15.0) as client:
        token_resp = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "redirect_uri": f"{settings.BACKEND_URL}/api/auth/google/callback",
                "grant_type": "authorization_code",
            },
        )
        if token_resp.status_code != 200:
            raise HTTPException(status_code=400, detail="Không thể xác thực mã Google OAuth.")

        access_token = token_resp.json().get("access_token")
        profile_resp = await client.get(
            "https://www.googleapis.com/oauth2/v3/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
        )
        if profile_resp.status_code != 200:
            raise HTTPException(status_code=400, detail="Không thể lấy thông tin tài khoản Google.")
        profile = profile_resp.json()

    user = _upsert_oauth_user(
        db=db,
        background_tasks=background_tasks,
        provider="google",
        oauth_id=str(profile["sub"]),
        email=profile.get("email", ""),
        full_name=profile.get("name", ""),
        avatar_url=profile.get("picture"),
    )
    jwt_token = create_access_token(subject=user.id, role=user.role)
    return RedirectResponse(f"{settings.FRONTEND_URL}/oauth-callback?token={jwt_token}")


@router.post("/oauth/google", response_model=TokenResponse)
async def google_token_exchange(
    payload: OAuthTokenExchangeRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Verify Google id_token or access_token sent directly from React SPA."""
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(
            "https://oauth2.googleapis.com/tokeninfo",
            params={"id_token": payload.token},
        )
        if resp.status_code != 200:
            resp = await client.get(
                "https://www.googleapis.com/oauth2/v3/userinfo",
                headers={"Authorization": f"Bearer {payload.token}"},
            )
        if resp.status_code != 200:
            raise HTTPException(status_code=401, detail="Google token không hợp lệ.")
        profile = resp.json()

    user = _upsert_oauth_user(
        db=db,
        background_tasks=background_tasks,
        provider="google",
        oauth_id=str(profile.get("sub")),
        email=profile.get("email", ""),
        full_name=profile.get("name", ""),
        avatar_url=profile.get("picture"),
    )
    jwt_token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=jwt_token, user=user)


# ==========================================
# FACEBOOK OAUTH2 (Redirect + Token Exchange)
# ==========================================

@router.get("/facebook/login")
def facebook_oauth_login():
    if not settings.FACEBOOK_APP_ID:
        raise HTTPException(status_code=500, detail="Chưa cấu hình FACEBOOK_APP_ID trong .env.")
    params = {
        "client_id": settings.FACEBOOK_APP_ID,
        "redirect_uri": f"{settings.BACKEND_URL}/api/auth/facebook/callback",
        "scope": "email,public_profile",
        "response_type": "code",
    }
    return RedirectResponse(f"https://www.facebook.com/v19.0/dialog/oauth?{urlencode(params)}")


@router.get("/facebook/callback")
async def facebook_oauth_callback(
    background_tasks: BackgroundTasks,
    code: str = Query(...),
    db: Session = Depends(get_db),
):
    if not settings.FACEBOOK_APP_ID or not settings.FACEBOOK_APP_SECRET:
        raise HTTPException(status_code=500, detail="Thiếu cấu hình Facebook OAuth2 trong .env.")

    async with httpx.AsyncClient(timeout=15.0) as client:
        token_resp = await client.get(
            "https://graph.facebook.com/v19.0/oauth/access_token",
            params={
                "client_id": settings.FACEBOOK_APP_ID,
                "client_secret": settings.FACEBOOK_APP_SECRET,
                "redirect_uri": f"{settings.BACKEND_URL}/api/auth/facebook/callback",
                "code": code,
            },
        )
        if token_resp.status_code != 200:
            raise HTTPException(status_code=400, detail="Không thể xác thực mã Facebook OAuth.")

        fb_access_token = token_resp.json().get("access_token")
        profile_resp = await client.get(
            "https://graph.facebook.com/me",
            params={"fields": "id,name,email,picture.type(large)", "access_token": fb_access_token},
        )
        if profile_resp.status_code != 200:
            raise HTTPException(status_code=400, detail="Không thể lấy thông tin tài khoản Facebook.")
        profile = profile_resp.json()

    avatar = profile.get("picture", {}).get("data", {}).get("url")
    user = _upsert_oauth_user(
        db=db,
        background_tasks=background_tasks,
        provider="facebook",
        oauth_id=str(profile["id"]),
        email=profile.get("email", ""),
        full_name=profile.get("name", ""),
        avatar_url=avatar,
    )
    jwt_token = create_access_token(subject=user.id, role=user.role)
    return RedirectResponse(f"{settings.FRONTEND_URL}/oauth-callback?token={jwt_token}")


@router.post("/oauth/facebook", response_model=TokenResponse)
async def facebook_token_exchange(
    payload: OAuthTokenExchangeRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Verify Facebook access_token sent directly from React SPA."""
    async with httpx.AsyncClient(timeout=15.0) as client:
        profile_resp = await client.get(
            "https://graph.facebook.com/me",
            params={"fields": "id,name,email,picture.type(large)", "access_token": payload.token},
        )
        if profile_resp.status_code != 200:
            raise HTTPException(status_code=401, detail="Facebook access token không hợp lệ.")
        profile = profile_resp.json()

    avatar = profile.get("picture", {}).get("data", {}).get("url")
    user = _upsert_oauth_user(
        db=db,
        background_tasks=background_tasks,
        provider="facebook",
        oauth_id=str(profile["id"]),
        email=profile.get("email", ""),
        full_name=profile.get("name", ""),
        avatar_url=avatar,
    )
    jwt_token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=jwt_token, user=user)
