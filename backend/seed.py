"""
Idempotent database seed script for Atelier Noir.
Creates:
- 1 Admin account (admin@ateliernoir.vn / Admin@123)
- 1 Demo Customer account (khachhang@ateliernoir.vn / User@123)
- 3 Categories: Mũ (Nón), Ví da, Nịt (Thắt lưng)
- 9 Luxury Products (3 per category) with imagery and specs
"""
from decimal import Decimal
from app.core.database import Base, SessionLocal, engine
from app.core.security import get_password_hash
import app.models  # noqa: F401
from app.models.category import Category
from app.models.product import Product
from app.models.user import User


CATEGORIES_DATA = [
    {
        "name": "Mũ (Nón)",
        "slug": "mu-non",
        "description": "Bộ sưu tập mũ Fedora len lông cừu, mũ lưỡi trai da lộn và mũ Beret thủ công tinh tế.",
        "image_url": "https://images.unsplash.com/photo-1514327605112-b887c0e61c0a?auto=format&fit=crop&w=900&q=80",
    },
    {
        "name": "Ví da",
        "slug": "vi-da",
        "description": "Ví da bò Ý Full-grain, ví kẹp thẻ tối giản và ví dáng dài khâu tay thủ công.",
        "image_url": "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80",
    },
    {
        "name": "Nịt (Thắt lưng)",
        "slug": "nit-that-lung",
        "description": "Thắt lưng da nguyên tấm khóa đồng nguyên khối, hoàn thiện cạnh sơn thủ công.",
        "image_url": "https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=80",
    },
]

PRODUCTS_DATA = [
    # --- MŨ (NÓN) ---
    {
        "category_slug": "mu-non",
        "name": "Mũ Fedora Len Lông Cừu Noir Classic",
        "slug": "mu-fedora-len-long-cuu-noir-classic",
        "description": "Phom dáng Fedora cổ điển chế tác từ 100% len lông cừu Úc ép nỉ mềm mịn, đai lụa đen nhám kết hợp charm kim loại vàng đồng tinh xảo.",
        "material": "100% Len lông cừu Úc (Wool Felt)",
        "color": "Đen nhám",
        "price": Decimal("1850000"),
        "original_price": Decimal("2200000"),
        "stock": 24,
        "image_url": "https://images.unsplash.com/photo-1514327605112-b887c0e61c0a?auto=format&fit=crop&w=900&q=80",
        "gallery_urls": [
            "https://images.unsplash.com/photo-1514327605112-b887c0e61c0a?auto=format&fit=crop&w=900&q=80"
        ],
        "is_featured": True,
    },
    {
        "category_slug": "mu-non",
        "name": "Mũ Lưỡi Trai Da Lộn Heritage Espresso",
        "slug": "mu-luoi-trai-da-lon-heritage-espresso",
        "description": "Thiết kế tối giản với bề mặt da lộn nhập khẩu Ý mềm mại, lót cotton thoáng khí và khóa chỉnh kích thước bằng đồng phay xước.",
        "material": "Da lộn Ý cao cấp (Italian Suede)",
        "color": "Nâu Espresso",
        "price": Decimal("1290000"),
        "original_price": Decimal("1550000"),
        "stock": 35,
        "image_url": "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=80",
        "gallery_urls": [
            "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=80"
        ],
        "is_featured": False,
    },
    {
        "category_slug": "mu-non",
        "name": "Mũ Flat Cap Cashmere Savile",
        "slug": "mu-flat-cap-cashmere-savile",
        "description": "Cảm hứng quý ông Anh Quốc đương đại, pha trộn len Cashmere giữ phom chuẩn và đường may giấu chỉ sắc nét.",
        "material": "Len Cashmere pha Wool",
        "color": "Xám than chì",
        "price": Decimal("1490000"),
        "original_price": None,
        "stock": 18,
        "image_url": "https://images.unsplash.com/photo-1575428652377-a2d80e2277fc?auto=format&fit=crop&w=900&q=80",
        "gallery_urls": [
            "https://images.unsplash.com/photo-1575428652377-a2d80e2277fc?auto=format&fit=crop&w=900&q=80"
        ],
        "is_featured": True,
    },
    # --- VÍ DA ---
    {
        "category_slug": "vi-da",
        "name": "Ví Ngang Da Bò Veg-Tan Milano Bifold",
        "slug": "vi-ngang-da-bo-veg-tan-milano-bifold",
        "description": "Chế tác từ da bò thuộc thảo mộc Tuscany, càng sử dụng càng lên nước bóng đẹp tự nhiên. Gồm 6 ngăn thẻ, 2 ngăn tiền mặt lót da bê mịn.",
        "material": "Da bò thuộc thảo mộc Ý (Full-grain Veg-Tan)",
        "color": "Nâu da Cognac",
        "price": Decimal("2150000"),
        "original_price": Decimal("2500000"),
        "stock": 30,
        "image_url": "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80",
        "gallery_urls": [
            "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80"
        ],
        "is_featured": True,
    },
    {
        "category_slug": "vi-da",
        "name": "Ví Đựng Thẻ Siêu Mỏng Obsidian Cardholder",
        "slug": "vi-dung-the-sieu-mong-obsidian-cardholder",
        "description": "Giải pháp tối giản cho túi vest hoặc quần âu. Da Epsom chống trầy xước, tích hợp lớp lót chống đọc trộm RFID và logo ép kim vàng đồng.",
        "material": "Da bò Epsom dập vân chống xước",
        "color": "Đen Obsidian",
        "price": Decimal("980000"),
        "original_price": Decimal("1150000"),
        "stock": 45,
        "image_url": "https://images.unsplash.com/photo-1606503825008-909a67e63c3d?auto=format&fit=crop&w=900&q=80",
        "gallery_urls": [
            "https://images.unsplash.com/photo-1606503825008-909a67e63c3d?auto=format&fit=crop&w=900&q=80"
        ],
        "is_featured": False,
    },
    {
        "category_slug": "vi-da",
        "name": "Ví Dài Cầm Tay Da Bê Pháp Atelier Long",
        "slug": "vi-dai-cam-tay-da-be-phap-atelier-long",
        "description": "Dáng ví dài thanh lịch với khóa kéo YKK Excella mạ vàng đồng, 12 khe thẻ, ngăn khóa kéo đựng tiền xu và ngăn đựng hộ chiếu tiện lợi.",
        "material": "Da bê Pháp (French Box Calfskin)",
        "color": "Đen nhám / Vàng đồng",
        "price": Decimal("3250000"),
        "original_price": Decimal("3650000"),
        "stock": 14,
        "image_url": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
        "gallery_urls": [
            "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80"
        ],
        "is_featured": True,
    },
    # --- NỊT (THẮT LƯNG) ---
    {
        "category_slug": "nit-that-lung",
        "name": "Thắt Lưng Da Nguyên Tấm Khóa Đồng Cổ Điển",
        "slug": "that-lung-da-nguyen-tam-khoa-dong-co-dien",
        "description": "Dây da bò nguyên tấm dày 3.8mm không ghép lớp, kết hợp mặt khóa đồng thau đúc nguyên khối xử lý mờ chống oxy hóa.",
        "material": "Da bò nguyên tấm (Full-grain Bridle Leather)",
        "color": "Nâu yên ngựa (Saddle Brown)",
        "price": Decimal("1750000"),
        "original_price": Decimal("2100000"),
        "stock": 28,
        "image_url": "https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=80",
        "gallery_urls": [
            "https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=80"
        ],
        "is_featured": True,
    },
    {
        "category_slug": "nit-that-lung",
        "name": "Thắt Lưng Công Sở Đảo Mặt Noir Reversible",
        "slug": "that-lung-cong-so-dao-mat-noir-reversible",
        "description": "Thiết kế thông minh 2 trong 1 với cơ chế xoay đầu khóa mượt mà: một mặt đen trơn trang trọng, một mặt nâu trầm lịch lãm.",
        "material": "Da bê 2 mặt cao cấp (Reversible Calfskin)",
        "color": "Đen / Nâu trầm",
        "price": Decimal("2390000"),
        "original_price": Decimal("2790000"),
        "stock": 20,
        "image_url": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
        "gallery_urls": [
            "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80"
        ],
        "is_featured": False,
    },
    {
        "category_slug": "nit-that-lung",
        "name": "Thắt Lưng Da Saffiano Khóa Trượt Tự Động Gold",
        "slug": "that-lung-da-saffiano-khoa-truot-tu-dong-gold",
        "description": "Mặt khóa trượt không cần đục lỗ, điều chỉnh chính xác từng milimet. Bề mặt da Saffiano chống nước nhẹ, phù hợp suit và trang phục tiệc tối.",
        "material": "Da bò Saffiano nhập khẩu",
        "color": "Đen nhám / Khóa vàng đồng",
        "price": Decimal("2650000"),
        "original_price": None,
        "stock": 16,
        "image_url": "https://images.unsplash.com/photo-1614164185128-e4ec99c436d7?auto=format&fit=crop&w=900&q=80",
        "gallery_urls": [
            "https://images.unsplash.com/photo-1614164185128-e4ec99c436d7?auto=format&fit=crop&w=900&q=80"
        ],
        "is_featured": True,
    },
]


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # 1. Seed Admin & Demo Customer
        if not db.query(User).filter(User.email == "admin@ateliernoir.vn").first():
            db.add(
                User(
                    username="admin",
                    email="admin@ateliernoir.vn",
                    hashed_password=get_password_hash("Admin@123"),
                    full_name="Quản Trị Viên Atelier Noir",
                    phone="0901234567",
                    address="128 Đồng Khởi, Quận 1, TP. Hồ Chí Minh",
                    role="admin",
                    is_active=True,
                    auth_provider="local",
                )
            )
            print("[SEED] Created Admin: admin@ateliernoir.vn / Admin@123")

        if not db.query(User).filter(User.email == "khachhang@ateliernoir.vn").first():
            db.add(
                User(
                    username="khachhang",
                    email="khachhang@ateliernoir.vn",
                    hashed_password=get_password_hash("User@123"),
                    full_name="Nguyễn Minh Khôi",
                    phone="0987654321",
                    address="45 Lê Lợi, Hải Châu, Đà Nẵng",
                    role="user",
                    is_active=True,
                    auth_provider="local",
                )
            )
            print("[SEED] Created Demo User: khachhang@ateliernoir.vn / User@123")

        db.commit()

        # 2. Seed Categories
        category_map: dict[str, Category] = {}
        for cat_data in CATEGORIES_DATA:
            cat = db.query(Category).filter(Category.slug == cat_data["slug"]).first()
            if not cat:
                cat = Category(**cat_data)
                db.add(cat)
                db.flush()
                print(f"[SEED] Created Category: {cat.name}")
            category_map[cat.slug] = cat
        db.commit()

        # 3. Seed 9 Products
        for prod_data in PRODUCTS_DATA:
            if db.query(Product).filter(Product.slug == prod_data["slug"]).first():
                continue
            data = dict(prod_data)
            cat_slug = data.pop("category_slug")
            product = Product(category_id=category_map[cat_slug].id, **data)
            db.add(product)
            print(f"[SEED] Created Product: {product.name}")

        db.commit()
        print("[SEED] Hoàn tất khởi tạo dữ liệu mẫu Atelier Noir!")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
