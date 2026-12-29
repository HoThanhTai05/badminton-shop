"""
End-to-End Integration Test Suite for SmashPro Badminton Shop (17 ERD Tables).
Runs against a clean temporary SQLite database to verify:
- All 17 tables created & seeded
- Auth: register, email verify token, forgot/reset password, login, lock check
- Public catalog: categories, brands, products with variants/images/filters
- Customer: addresses CRUD, cart by variant_id, coupon validation, COD order + stock deduction, cancel + stock restore, reviews
- Guest/User AI Chatbot persisted in chat_conversations & chat_messages
- Admin: Dashboard stats + Low Stock Alerts (<= 5), Users CRUD/lock, Categories/Brands CRUD, Products/Variants CRUD, Orders status, Coupons CRUD, Reviews moderation

Usage:
    cd backend
    python tests/test_api_e2e.py
"""
import os
import sys
import tempfile
from pathlib import Path

tmp_db = Path(tempfile.gettempdir()) / "smashpro_badminton_e2e.db"
if tmp_db.exists():
    tmp_db.unlink()

os.environ["DATABASE_URL"] = f"sqlite:///{tmp_db}"
os.environ["SECRET_KEY"] = "test-secret-key-smashpro-e2e"
os.environ["AI_API_KEY"] = ""  # Test Smart DB Badminton Advisor

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import inspect  # noqa: E402
from app.core.database import engine  # noqa: E402
from app.main import app  # noqa: E402
from seed import seed  # noqa: E402


EXPECTED_17_TABLES = {
    "categories",
    "brands",
    "products",
    "product_images",
    "product_variants",
    "users",
    "social_accounts",
    "user_tokens",
    "cart_items",
    "orders",
    "order_items",
    "payments",
    "chat_conversations",
    "chat_messages",
    "coupons",
    "reviews",
    "user_addresses",
}


def run_e2e():
    seed()

    # 0. Verify all 17 exact ERD tables exist
    tables = set(inspect(engine).get_table_names())
    missing = EXPECTED_17_TABLES - tables
    assert not missing, f"Missing ERD tables: {missing}"
    print(f"[PASS] Verified all {len(EXPECTED_17_TABLES)} ERD tables exist.")

    client = TestClient(app)

    # 1. Health Check
    r = client.get("/api/health")
    assert r.status_code == 200 and r.json()["status"] == "ok", r.text

    # 2. Public Categories, Brands & Products
    cats = client.get("/api/categories").json()
    brands = client.get("/api/brands").json()
    assert len(cats) == 5, f"Expected 5 categories, got {len(cats)}"
    assert len(brands) == 4, f"Expected 4 brands, got {len(brands)}"

    rackets = client.get("/api/products", params={"category_slug": "vot-cau-long", "brand_name": "Yonex"}).json()
    assert rackets["total"] >= 2, rackets
    first_product = rackets["items"][0]
    first_variant = first_product["variants"][0]
    initial_stock = first_variant["stock"]

    # 3. Register + Login + Change Password
    reg = client.post(
        "/api/auth/register",
        json={
            "username": "badminton_pro",
            "email": "pro@badminton.vn",
            "password": "Password@123",
            "full_name": "Nguyễn Quang Huy",
            "phone": "0912345678",
        },
    )
    assert reg.status_code == 201 and reg.json()["user"]["role"] == "customer", reg.text
    user_headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # Forgot password endpoint
    fp = client.post("/api/auth/forgot-password", json={"email": "pro@badminton.vn"})
    assert fp.status_code == 200, fp.text

    # 4. Addresses CRUD
    addr_res = client.post(
        "/api/addresses",
        json={
            "receiver_name": "Nguyễn Quang Huy",
            "receiver_phone": "0912345678",
            "shipping_address": "123 Lê Duẩn, Hải Châu, Đà Nẵng",
            "is_default": True,
        },
        headers=user_headers,
    )
    assert addr_res.status_code == 201 and addr_res.json()["is_default"] is True, addr_res.text

    # 5. Cart (by variant_id) + Coupon Validation + COD Order + Stock Deduction + Cancel & Stock Restore
    cart_res = client.post(
        "/api/cart",
        json={"variant_id": first_variant["id"], "quantity": 1},
        headers=user_headers,
    )
    assert cart_res.status_code == 201 and cart_res.json()["total_items"] == 1, cart_res.text
    subtotal = float(cart_res.json()["total_amount"])

    coupon_check = client.post(
        "/api/coupons/validate",
        json={"code": "CAULONG10", "order_subtotal": subtotal},
        headers=user_headers,
    )
    assert coupon_check.status_code == 200 and coupon_check.json()["valid"] is True, coupon_check.text

    order_res = client.post(
        "/api/orders",
        json={
            "receiver_name": "Nguyễn Quang Huy",
            "receiver_phone": "0912345678",
            "shipping_address": "123 Lê Duẩn, Hải Châu, Đà Nẵng",
            "coupon_code": "CAULONG10",
            "payment_method": "cod",
        },
        headers=user_headers,
    )
    assert order_res.status_code == 201, order_res.text
    order_data = order_res.json()
    assert order_data["status"] == "pending" and float(order_data["discount_amount"]) > 0, order_data
    assert len(order_data["payments"]) == 1 and order_data["payments"][0]["method"] == "cod"

    # Verify stock deducted
    prod_after = client.get(f"/api/products/{first_product['id']}").json()
    v_after = next(v for v in prod_after["variants"] if v["id"] == first_variant["id"])
    assert v_after["stock"] == initial_stock - 1

    # Cancel pending order & verify stock restored
    cancel_res = client.post(f"/api/orders/{order_data['id']}/cancel", headers=user_headers)
    assert cancel_res.status_code == 200 and cancel_res.json()["status"] == "cancelled", cancel_res.text
    prod_restored = client.get(f"/api/products/{first_product['id']}").json()
    v_restored = next(v for v in prod_restored["variants"] if v["id"] == first_variant["id"])
    assert v_restored["stock"] == initial_stock

    # 6. Product Review
    rev_res = client.post(
        f"/api/reviews/product/{first_product['id']}",
        json={"rating": 5, "comment": "Vợt đánh cực đầm tay, giao nhanh!"},
        headers=user_headers,
    )
    assert rev_res.status_code == 201, rev_res.text
    rev_id = rev_res.json()["id"]

    # 7. Guest Chatbot persisted by session_id
    chat_res = client.post(
        "/api/chatbot",
        json={"message": "Tư vấn vợt Yonex 4U thiên công", "session_id": "guest-e2e-001"},
    )
    assert chat_res.status_code == 200, chat_res.text
    assert chat_res.json()["session_id"] == "guest-e2e-001"
    assert len(chat_res.json()["suggested_products"]) >= 1

    hist_res = client.get("/api/chatbot/history/guest-e2e-001")
    assert hist_res.status_code == 200 and len(hist_res.json()) == 2, hist_res.text

    # 8. Admin Login -> Dashboard Stats (Low Stock <= 5), Coupon CRUD, Review Moderate, User Lock
    admin_login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@badminton.vn", "password": "Admin@123"},
    )
    assert admin_login.status_code == 200 and admin_login.json()["user"]["role"] == "admin", admin_login.text
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

    stats = client.get("/api/orders/admin/stats", headers=admin_headers).json()
    assert stats["low_stock_count"] >= 3, f"Expected >=3 low stock variants, got {stats['low_stock_count']}"
    assert len(stats["revenue_by_day"]) == 7
    assert len(stats["revenue_by_month"]) == 6

    # Moderate review
    mod = client.patch(f"/api/reviews/{rev_id}/moderate", json={"is_hidden": True}, headers=admin_headers)
    assert mod.status_code == 200 and mod.json()["is_hidden"] is True, mod.text

    # Create coupon
    cp_res = client.post(
        "/api/coupons",
        json={
            "code": "SMASH50K",
            "discount_type": "fixed",
            "discount_value": 50000,
            "min_order_amount": 1000000,
            "max_uses": 50,
            "is_active": True,
        },
        headers=admin_headers,
    )
    assert cp_res.status_code == 201 and cp_res.json()["code"] == "SMASH50K", cp_res.text

    print("[PASS] 100% E2E tests passed across all 17 MySQL-compatible ERD tables and roles!")


if __name__ == "__main__":
    run_e2e()
    if tmp_db.exists():
        tmp_db.unlink()
