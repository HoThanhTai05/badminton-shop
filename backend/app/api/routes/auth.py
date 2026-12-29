import re
import secrets
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode
import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from fastapi.responses import RedirectResponse
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.api.deps import get_current_active_user
from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    create_access_token,
    generate_secure_token,
    get_password_hash,
    hash_token,
    verify_password,
)
from app.models.user import SocialAccount, User, UserToken
from app.schemas.auth import (
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    OAuthTokenExchangeRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
    VerifyEmailRequest,
)
from app.services.email_service import (
    send_password_reset_email,
    send_verification_email,
    send_welcome_email,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _utcnow_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _generate_unique_username(db: Session, base: str) -> str:
    clean = re.sub(r"[^a-zA-Z0-9_]", "", base.lower())[:24] or "player"
    candidate = clean
    while db.query(User).filter(User.username == candidate).first():
        candidate = f"{clean}_{secrets.token_hex(2)}"
    return candidate


def _create_user_token(db: Session, user_id: int, token_type: str, ttl_minutes: int) -> str:
    raw, token_hash = generate_secure_token()
    db_token = UserToken(
        user_id=user_id,
        type=token_type,
        token_hash=token_hash,
        expires_at=_utcnow_naive() + timedelta(minutes=ttl_minutes),
    )
    db.add(db_token)
    db.commit()
    return raw


def _upsert_oauth_user(
    db: Session,
    background_tasks: BackgroundTasks,
    provider: str,
    provider_user_id: str,
    email: str,
    full_name: str,
    avatar_url: str | None = None,
) -> User:
    social = (
        db.query(SocialAccount)
        .filter(
            SocialAccount.provider == provider,
            SocialAccount.provider_user_id == provider_user_id,
        )
        .first()
    )
    user = social.user if social else None

    if not user and email:
        user = db.query(User).filter(User.email == email.lower().strip()).first()

    if user:
        if user.status != "active":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Tài khoản của bạn hiện đang bị khóa.",
            )
        if not social:
            db.add(
                SocialAccount(
                    user_id=user.id,
                    provider=provider,
                    provider_user_id=provider_user_id,
                )
            )
        if avatar_url and not user.avatar_url:
            user.avatar_url = avatar_url
        if not user.email_verified_at:
            user.email_verified_at = _utcnow_naive()
        db.commit()
        db.refresh(user)
        return user

    fallback_email = (email or "").lower().strip() or f"{provider}_{provider_user_id}@social.badminton.vn"
    base_name = fallback_email.split("@")[0] if email else f"{provider}_{provider_user_id[:8]}"
    new_user = User(
        username=_generate_unique_username(db, base_name),
        email=fallback_email,
        password_hash=None,
        full_name=full_name or "Vận động viên SmashPro",
        avatar_url=avatar_url,
        role="customer",
        status="active",
        email_verified_at=_utcnow_naive(),
    )
    db.add(new_user)
    db.flush()

    db.add(
        SocialAccount(
            user_id=new_user.id,
            provider=provider,
            provider_user_id=provider_user_id,
        )
    )
    db.commit()
    db.refresh(new_user)

    if email:
        background_tasks.add_task(send_welcome_email, new_user.email, new_user.full_name or "")
    return new_user


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    username = payload.username.strip()
    email = payload.email.lower().strip()
    exists = (
        db.query(User)
        .filter(or_(User.username == username, User.email == email))
        .first()
    )
    if exists:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tên đăng nhập hoặc email đã được sử dụng.",
        )

    user = User(
        username=username,
        email=email,
        password_hash=get_password_hash(payload.password),
        full_name=payload.full_name.strip() or username,
        phone=payload.phone,
        role="customer",
        status="active",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    raw_verify_token = _create_user_token(db, user.id, "verify_email", ttl_minutes=60 * 24)
    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={raw_verify_token}"
    background_tasks.add_task(
        send_verification_email, user.email, user.full_name or user.username, verify_url
    )

    token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=token, user=user)


@router.post("/verify-email", response_model=MessageResponse)
def verify_email(payload: VerifyEmailRequest, db: Session = Depends(get_db)):
    token_hash = hash_token(payload.token.strip())
    db_token = (
        db.query(UserToken)
        .filter(
            UserToken.type == "verify_email",
            UserToken.token_hash == token_hash,
        )
        .first()
    )
    if not db_token or db_token.used_at is not None or db_token.expires_at < _utcnow_naive():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Liên kết xác thực email không hợp lệ hoặc đã hết hạn.",
        )

    user = db.query(User).filter(User.id == db_token.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Không tìm thấy tài khoản.")

    now = _utcnow_naive()
    db_token.used_at = now
    user.email_verified_at = now
    db.commit()
    return MessageResponse(message="Xác thực email thành công! Tài khoản của bạn đã được kích hoạt.")


@router.post("/resend-verification", response_model=MessageResponse)
def resend_verification(
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    if current_user.email_verified_at is not None:
        return MessageResponse(message="Email của bạn đã được xác thực trước đó.")

    raw_verify_token = _create_user_token(db, current_user.id, "verify_email", ttl_minutes=60 * 24)
    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={raw_verify_token}"
    background_tasks.add_task(
        send_verification_email,
        current_user.email,
        current_user.full_name or current_user.username,
        verify_url,
    )
    return MessageResponse(message="Đã gửi lại email xác thực tới hộp thư của bạn.")


@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(
    payload: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email).first()
    if user and user.status == "active":
        raw_reset_token = _create_user_token(db, user.id, "reset_password", ttl_minutes=60)
        reset_url = f"{settings.FRONTEND_URL}/reset-password?token={raw_reset_token}"
        background_tasks.add_task(
            send_password_reset_email,
            user.email,
            user.full_name or user.username,
            reset_url,
        )
    # Generic response to prevent email enumeration
    return MessageResponse(
        message="Nếu email tồn tại trong hệ thống, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu qua email."
    )


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    token_hash = hash_token(payload.token.strip())
    db_token = (
        db.query(UserToken)
        .filter(
            UserToken.type == "reset_password",
            UserToken.token_hash == token_hash,
        )
        .first()
    )
    if not db_token or db_token.used_at is not None or db_token.expires_at < _utcnow_naive():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.",
        )

    user = db.query(User).filter(User.id == db_token.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Không tìm thấy tài khoản.")

    user.password_hash = get_password_hash(payload.new_password)
    db_token.used_at = _utcnow_naive()
    db.commit()
    return MessageResponse(message="Đặt lại mật khẩu thành công! Bạn có thể đăng nhập với mật khẩu mới.")


@router.post("/login", response_model=TokenResponse)
def login_json(payload: LoginRequest, db: Session = Depends(get_db)):
    ident = payload.identifier.strip()
    user = (
        db.query(User)
        .filter(or_(User.username == ident, User.email == ident.lower()))
        .first()
    )
    if not user or not user.password_hash or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Thông tin đăng nhập không chính xác.",
        )
    if user.status != "active":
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
        provider_user_id=str(profile["sub"]),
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
        provider_user_id=str(profile.get("sub")),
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
        provider_user_id=str(profile["id"]),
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
        provider_user_id=str(profile["id"]),
        email=profile.get("email", ""),
        full_name=profile.get("name", ""),
        avatar_url=avatar,
    )
    jwt_token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=jwt_token, user=user)
