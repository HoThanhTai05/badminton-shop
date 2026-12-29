# SMASHPRO BADMINTON — Website Thương Mại Điện Tử Dụng Cụ Cầu Lông

Dự án Full-Stack E-Commerce bán dụng cụ cầu lông (Vợt cầu lông, Giày cầu lông, Quả cầu lông, Balo & Túi vợt, Phụ kiện cước/quấn cán) xây dựng trên **FastAPI (Python)** + **ReactJS (Vite + Tailwind CSS)** + **MySQL (SQLAlchemy + PyMySQL)** theo chuẩn **17 bảng ERD** (14 bảng cốt lõi + 3 bảng mở rộng `coupons`, `reviews`, `user_addresses`).

## 1. Cấu trúc Cơ sở dữ liệu (17 Bảng MySQL)
- **14 bảng cốt lõi:** `categories`, `brands`, `products`, `product_images`, `product_variants`, `users`, `social_accounts`, `user_tokens`, `cart_items`, `orders`, `order_items`, `payments`, `chat_conversations`, `chat_messages`.
- **3 bảng mở rộng:** `coupons`, `reviews`, `user_addresses`.

## 2. Hướng dẫn chạy Backend (FastAPI + MySQL)
Tạo database trên MySQL / Railway / MySQL Workbench:
```sql
CREATE DATABASE badminton_shop_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
Cài đặt và khởi chạy:
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate | macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Cấu hình DATABASE_URL (mysql+pymysql://...), SECRET_KEY, MAILTRAP, STRIPE, OAuth2, AI_API_KEY
python seed.py
uvicorn app.main:app --reload --port 8000
```
- **Admin mẫu:** `admin@badminton.vn` / `Admin@123`
- **Khách hàng mẫu:** `khachhang@badminton.vn` / `User@123`
- **Mã giảm giá mẫu:** `CAULONG10` (giảm 10%), `FREESHIP` (giảm 30.000₫)
- **Swagger API Docs:** `http://localhost:8000/docs`

## 3. Hướng dẫn chạy Frontend (ReactJS + Vite + Tailwind CSS)
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Truy cập website tại `http://localhost:5173` (và trang quản trị tại `http://localhost:5173/admin`).

## 4. Kiểm thử End-to-End (17 Bảng ERD & Toàn bộ API)
```bash
cd backend
python tests/test_api_e2e.py
```
