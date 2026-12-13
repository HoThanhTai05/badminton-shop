# ATELIER NOIR — Website Bán Phụ Kiện Thời Trang Cao Cấp (Mũ, Ví da, Nịt)

Dự án Fullstack hoàn chỉnh (Phase 1 → Phase 4) gồm Backend FastAPI + MySQL 8.0 và Frontend ReactJS (Vite) + Tailwind CSS + Framer Motion.

## 1. Cấu trúc thư mục
- `/backend`: FastAPI, SQLAlchemy 2.0, PyMySQL, JWT + Google/Facebook OAuth2, Mailtrap SMTP, Stripe Checkout (Test Mode), Chatbot AI/Smart DB, `seed.py`, `tests/test_api_e2e.py`.
- `/frontend`: ReactJS (Vite), Tailwind CSS (palette `#0F0F0F`, `#FAF9F6`, `#8B5A2B`, `#D4AF37`), Framer Motion, Lucide React, Axios, React Router DOM, React Hot Toast.

## 2. Hướng dẫn chạy Backend
```sql
CREATE DATABASE atelier_noir_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate | macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Điền DATABASE_URL, SECRET_KEY, MAILTRAP_USER/PASS, STRIPE_SECRET_KEY (và OAuth2/AI key nếu dùng)
python seed.py
uvicorn app.main:app --reload --port 8000
```
- **Admin mẫu:** `admin@ateliernoir.vn` / `Admin@123`
- **Khách hàng mẫu:** `khachhang@ateliernoir.vn` / `User@123`
- **Swagger UI:** `http://localhost:8000/docs`

## 3. Hướng dẫn chạy Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Truy cập website tại `http://localhost:5173`.

## 4. Kiểm thử End-to-End (Phase 4)
Chạy bộ test tự động kiểm tra toàn bộ luồng Auth, Sản phẩm, Giỏ hàng, Đơn hàng, Admin Dashboard và Chatbot:
```bash
cd backend
python tests/test_api_e2e.py
```
