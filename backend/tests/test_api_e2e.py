"""
Phase 4 End-to-End Integration Test Suite for Atelier Noir Backend.
Runs against a temporary SQLite database so you can verify all core flows
(Auth, Seed, Products Filter, Cart, Order, Admin Stats, Chatbot) in seconds.

Usage:
    cd backend
    python tests/test_api_e2e.py
"""
import os
import sys
import tempfile
from pathlib import Path

# Point DATABASE_URL to a clean temporary SQLite DB before importing app modules
tmp_db = Path(tempfile.gettempdir()) / "atelier_noir_e2e_test.db"
if tmp_db.exists():
    tmp_db.unlink()

os.environ["DATABASE_URL"] = f"sqlite:///{tmp_db}"
os.environ["SECRET_KEY"] = "test-secret-key-e2e"
os.environ["AI_API_KEY"] = ""  # Test Smart DB Chatbot fallback

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402
from seed import seed  # noqa: E402


def run_e2e():
    seed()
    client = TestClient(app)

    # 1. Health Check
    r = client.get("/api/health")
    assert r.status_code == 200 and r.json()["status"] == "ok", r.text

    # 2. Public Categories & Products Filter
    cats = client.get("/api/categories").json()
    assert len(cats) == 3, f"Expected 3 categories, got {len(cats)}"

    wallets = client.get("/api/products", params={"category_slug": "vi-da", "max_price": 2500000}).json()
    assert wallets["total"] >= 2, "Expected seeded wallets under 2.5M VND"
    first_product_id = wallets["items"][0]["id"]

    # 3. Register new customer + JWT Auth
    reg = client.post(
        "/api/auth/register",
        json={
            "username": "e2e_tester",
            "email": "e2e_tester@ateliernoir.vn",
            "password": "Password@123",
            "full_name": "Khách Hàng Kiểm Thử",
        },
    )
    assert reg.status_code == 201, reg.text
    user_token = reg.json()["access_token"]
    user_headers = {"Authorization": f"Bearer {user_token}"}

    # 4. Cart Add -> Update -> Create Order
    c_add = client.post("/api/cart", json={"product_id": first_product_id, "quantity": 2}, headers=user_headers)
    assert c_add.status_code == 201 and c_add.json()["total_items"] == 2, c_add.text

    order_res = client.post(
        "/api/orders",
        json={
            "shipping_name": "Khách Hàng Kiểm Thử",
            "shipping_phone": "0909123456",
            "shipping_address": "128 Đồng Khởi, Quận 1, TP.HCM",
        },
        headers=user_headers,
    )
    assert order_res.status_code == 201 and order_res.json()["status"] == "Pending", order_res.text
    order_id = order_res.json()["id"]

    # 5. Admin Login -> Update Order Status -> Dashboard Stats
    admin_login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@ateliernoir.vn", "password": "Admin@123"},
    )
    assert admin_login.status_code == 200, admin_login.text
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

    st_res = client.patch(
        f"/api/orders/{order_id}/status",
        json={"status": "Paid"},
        headers=admin_headers,
    )
    assert st_res.status_code == 200 and st_res.json()["status"] == "Paid", st_res.text

    stats = client.get("/api/orders/admin/stats", headers=admin_headers).json()
    assert stats["total_orders"] == 1 and float(stats["total_revenue"]) > 0, stats

    # 6. Smart DB Chatbot
    chat = client.post("/api/chatbot", json={"message": "Gợi ý ví da thật dưới 2.5 triệu"})
    assert chat.status_code == 200, chat.text
    chat_data = chat.json()
    assert chat_data["mode"] == "smart_db" and len(chat_data["suggested_products"]) >= 1, chat_data

    print("[PASS] Toàn bộ luồng kiểm thử E2E Phase 4 (Auth, Products, Cart, Order, Admin, Chatbot) đạt 100%!")


if __name__ == "__main__":
    run_e2e()
    if tmp_db.exists():
        tmp_db.unlink()
