"""
Idempotent database seed script for SmashPro Badminton Shop.
Compatible with MySQL (mysql+pymysql://) on Railway / MySQL Workbench and SQLite for local tests.

Creates:
- 1 Admin account: admin@badminton.vn / Admin@123
- 1 Demo Customer account: khachhang@badminton.vn / User@123 (+ default address)
- 5 Categories: Vợt cầu lông, Giày cầu lông, Quả cầu lông, Balo & Túi vợt, Phụ kiện
- 4 Brands: Yonex, Li-Ning, Victor, Mizuno
- 13 Real Badminton Products with multiple product_variants & product_images
  (including several variants with stock <= 5 to demonstrate Low Stock Alerts on Admin Dashboard)
- 2 Sample Coupons: CAULONG10 (10% off), FREESHIP (30.000đ off)
- Initial verified product reviews & 1 sample completed order for Dashboard charts
"""
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from app.core.database import Base, SessionLocal, engine
from app.core.security import get_password_hash
import app.models  # noqa: F401 - register all 17 ORM tables
from app.models.category import Brand, Category
from app.models.coupon import Coupon
from app.models.order import Order, OrderItem, Payment
from app.models.product import Product, ProductImage, ProductVariant
from app.models.review import Review
from app.models.user import User, UserAddress


CATEGORIES_DATA = [
    {"name": "Vợt cầu lông", "slug": "vot-cau-long"},
    {"name": "Giày cầu lông", "slug": "giay-cau-long"},
    {"name": "Quả cầu lông", "slug": "qua-cau-long"},
    {"name": "Balo & Túi vợt", "slug": "balo-tui-vot"},
    {"name": "Phụ kiện", "slug": "phu-kien"},
]

BRANDS_DATA = [
    {"name": "Yonex", "logo_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/Logo-Yonex.svg/320px-Logo-Yonex.svg.png"},
    {"name": "Li-Ning", "logo_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/70/Li-Ning_logo.svg/320px-Li-Ning_logo.svg.png"},
    {"name": "Victor", "logo_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d2/VICTOR_logo.svg/320px-VICTOR_logo.svg.png"},
    {"name": "Mizuno", "logo_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/Mizuno_logo.svg/320px-Mizuno_logo.svg.png"},
]

# High-quality sports / badminton photography
IMG_RACKET_1 = "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=80"
IMG_RACKET_2 = "https://images.unsplash.com/photo-1613918431703-aa50889e3be8?auto=format&fit=crop&w=900&q=80"
IMG_RACKET_3 = "https://images.unsplash.com/photo-1599391398131-cd12dfc6c24e?auto=format&fit=crop&w=900&q=80"
IMG_RACKET_4 = "https://images.unsplash.com/photo-1521537634581-0dced2fee2ef?auto=format&fit=crop&w=900&q=80"
IMG_SHOE_1 = "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80"
IMG_SHOE_2 = "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=900&q=80"
IMG_SHOE_3 = "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=900&q=80"
IMG_SHUTTLE_1 = "https://images.unsplash.com/photo-1599474924187-334a4ae5bd3c?auto=format&fit=crop&w=900&q=80"
IMG_BAG_1 = "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80"
IMG_BAG_2 = "https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?auto=format&fit=crop&w=900&q=80"
IMG_ACC_1 = "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=900&q=80"

PRODUCTS_DATA = [
    # 1. Vợt cầu lông Yonex Astrox 100ZZ
    {
        "category_slug": "vot-cau-long",
        "brand_name": "Yonex",
        "name": "Vợt Cầu Lông Yonex Astrox 100ZZ Kurenai",
        "slug": "yonex-astrox-100zz-kurenai",
        "description": "Siêu phẩm thiên công đầu bảng của Yonex với đũa Hyper Slim Shaft siêu nhỏ, công nghệ Namd và Rotational Generator System giúp đập cầu uy lực liên tiếp. Phù hợp người chơi bán chuyên đến chuyên nghiệp có lực cổ tay tốt.",
        "images": [IMG_RACKET_1, IMG_RACKET_2],
        "variants": [
            {"sku": "YNX-100ZZ-4UG5-RED", "name": "4U-G5 / Đỏ Kurenai", "price": Decimal("4650000"), "stock": 3},  # Low stock!
            {"sku": "YNX-100ZZ-3UG5-RED", "name": "3U-G5 / Đỏ Kurenai", "price": Decimal("4750000"), "stock": 8},
            {"sku": "YNX-100ZZ-4UG5-NVY", "name": "4U-G5 / Dark Navy", "price": Decimal("4690000"), "stock": 12},
        ],
    },
    # 2. Vợt cầu lông Li-Ning Axforce 90 Tiger Max
    {
        "category_slug": "vot-cau-long",
        "brand_name": "Li-Ning",
        "name": "Vợt Cầu Lông Li-Ning Axforce 90 Tiger Max",
        "slug": "li-ning-axforce-90-tiger-max",
        "description": "Dòng vợt tấn công đỉnh cao của Li-Ning sử dụng sợi Carbon M50 siêu đàn hồi, trục 6.2mm tốc độ phục hồi nhanh cho những pha smash cắm sân đầy uy lực.",
        "images": [IMG_RACKET_2, IMG_RACKET_1],
        "variants": [
            {"sku": "LN-AX90-4UG5", "name": "4U-G5 / Đen Đỏ Tiger", "price": Decimal("4190000"), "stock": 14},
            {"sku": "LN-AX90-3UG5", "name": "3U-G5 / Đen Đỏ Tiger", "price": Decimal("4290000"), "stock": 4},  # Low stock!
        ],
    },
    # 3. Vợt cầu lông Victor Thruster Ryuga II
    {
        "category_slug": "vot-cau-long",
        "brand_name": "Victor",
        "name": "Vợt Cầu Lông Victor Thruster Ryuga II",
        "slug": "victor-thruster-ryuga-ii",
        "description": "Kế thừa sức mạnh từ dòng Ryuga huyền thoại của Lee Zii Jia, tích hợp cán cầm Free Core chống rung và khung Power Box tăng độ ổn định khi đập cầu.",
        "images": [IMG_RACKET_3, IMG_RACKET_1],
        "variants": [
            {"sku": "VIC-RYUGA2-4UG5", "name": "4U-G5 / Tím Đen", "price": Decimal("3550000"), "stock": 15},
            {"sku": "VIC-RYUGA2-3UG5", "name": "3U-G5 / Tím Đen", "price": Decimal("3650000"), "stock": 9},
        ],
    },
    # 4. Vợt cầu lông Yonex Nanoflare 800 Pro
    {
        "category_slug": "vot-cau-long",
        "brand_name": "Yonex",
        "name": "Vợt Cầu Lông Yonex Nanoflare 800 Pro",
        "slug": "yonex-nanoflare-800-pro",
        "description": "Vợt nhẹ đầu chuyên đánh đôi, phản tạt và tì đè tốc độ cao. Công nghệ Sonic Flare System cùng khung khí động học giúp vung vợt nhanh như chớp.",
        "images": [IMG_RACKET_4, IMG_RACKET_2],
        "variants": [
            {"sku": "YNX-NF800P-4UG5", "name": "4U-G5 / Xanh Đen Deep Green", "price": Decimal("3890000"), "stock": 18},
            {"sku": "YNX-NF800P-3UG5", "name": "3U-G5 / Xanh Đen Deep Green", "price": Decimal("3950000"), "stock": 10},
        ],
    },
    # 5. Vợt cầu lông Mizuno JPX Limited Edition Attack
    {
        "category_slug": "vot-cau-long",
        "brand_name": "Mizuno",
        "name": "Vợt Cầu Lông Mizuno JPX Limited Attack",
        "slug": "mizuno-jpx-limited-attack",
        "description": "Vợt công thủ toàn diện dễ làm quen từ Nhật Bản, khung Aero Hexagram cắt gió mượt mà, hỗ trợ tối đa cho cả người chơi phong trào lẫn bán chuyên.",
        "images": [IMG_RACKET_1, IMG_RACKET_4],
        "variants": [
            {"sku": "MIZ-JPX-4UG5", "name": "4U-G5 / Đen Bạc", "price": Decimal("2890000"), "stock": 20},
            {"sku": "MIZ-JPX-5UG5", "name": "5U-G5 / Trắng Đỏ (Nhẹ dễ chơi)", "price": Decimal("2790000"), "stock": 16},
        ],
    },
    # 6. Vợt cầu lông Li-Ning Halbertec 2000 (Người mới / Tầm trung)
    {
        "category_slug": "vot-cau-long",
        "brand_name": "Li-Ning",
        "name": "Vợt Cầu Lông Li-Ning Halbertec 2000",
        "slug": "li-ning-halbertec-2000",
        "description": "Lựa chọn quốc dân cho người mới chơi và học sinh sinh viên. Điểm cân bằng 295mm, thân dẻo trợ lực giúp phông cầu cuối sân nhẹ nhàng và kiểm soát cầu chính xác.",
        "images": [IMG_RACKET_3, IMG_RACKET_4],
        "variants": [
            {"sku": "LN-HB2000-4UG5", "name": "4U-G5 / Trắng Xanh Neon", "price": Decimal("1350000"), "stock": 30},
            {"sku": "LN-HB2000-3UG5", "name": "3U-G5 / Trắng Hồng", "price": Decimal("1350000"), "stock": 22},
        ],
    },
    # 7. Giày cầu lông Yonex Power Cushion 65Z3
    {
        "category_slug": "giay-cau-long",
        "brand_name": "Yonex",
        "name": "Giày Cầu Lông Yonex Power Cushion 65Z3",
        "slug": "yonex-power-cushion-65z3",
        "description": "Đôi giày cầu lông huyền thoại được các tay vợt top thế giới tin dùng. Đệm Power Cushion+ hấp thụ chấn động vượt trội, đế Radial Blade bám sân cực chắc trên mọi mặt thảm.",
        "images": [IMG_SHOE_1, IMG_SHOE_2],
        "variants": [
            {"sku": "YNX-65Z3-40-WHT", "name": "Size 40 / Trắng Đỏ", "price": Decimal("2690000"), "stock": 14},
            {"sku": "YNX-65Z3-41-WHT", "name": "Size 41 / Trắng Đỏ", "price": Decimal("2690000"), "stock": 2},  # Low stock!
            {"sku": "YNX-65Z3-42-BLK", "name": "Size 42 / Đen Neon", "price": Decimal("2750000"), "stock": 11},
            {"sku": "YNX-65Z3-43-BLK", "name": "Size 43 / Đen Neon", "price": Decimal("2750000"), "stock": 9},
        ],
    },
    # 8. Giày cầu lông Mizuno Wave Claw 3
    {
        "category_slug": "giay-cau-long",
        "brand_name": "Mizuno",
        "name": "Giày Cầu Lông Mizuno Wave Claw 3",
        "slug": "mizuno-wave-claw-3",
        "description": "Thiết kế form rộng chuẩn bàn chân người Việt, tích hợp công nghệ Mizuno Enerzy và tấm sóng Wave tăng tốc độ bật nhảy và bảo vệ cổ chân an toàn.",
        "images": [IMG_SHOE_2, IMG_SHOE_3],
        "variants": [
            {"sku": "MIZ-WC3-40", "name": "Size 40 / Trắng Xanh Navy", "price": Decimal("2450000"), "stock": 15},
            {"sku": "MIZ-WC3-41", "name": "Size 41 / Trắng Xanh Navy", "price": Decimal("2450000"), "stock": 12},
            {"sku": "MIZ-WC3-42", "name": "Size 42 / Trắng Xanh Navy", "price": Decimal("2450000"), "stock": 10},
        ],
    },
    # 9. Giày cầu lông Victor P9200TTY
    {
        "category_slug": "giay-cau-long",
        "brand_name": "Victor",
        "name": "Giày Cầu Lông Victor A970 NitroLite",
        "slug": "victor-a970-nitrolite",
        "description": "Đệm NitroLite siêu nhẹ kết hợp thanh chống xoắn Carbon ổn định tuyệt đối trong những pha đổi hướng đột ngột cường độ cao.",
        "images": [IMG_SHOE_3, IMG_SHOE_1],
        "variants": [
            {"sku": "VIC-A970-40", "name": "Size 40 / Trắng Bạc", "price": Decimal("2390000"), "stock": 11},
            {"sku": "VIC-A970-41", "name": "Size 41 / Trắng Bạc", "price": Decimal("2390000"), "stock": 13},
            {"sku": "VIC-A970-42", "name": "Size 42 / Đen Vàng", "price": Decimal("2390000"), "stock": 5},  # Low stock!
        ],
    },
    # 10. Quả cầu lông Yonex Aerosensa 50 (AS-50)
    {
        "category_slug": "qua-cau-long",
        "brand_name": "Yonex",
        "name": "Ống Quả Cầu Lông Yonex Aerosensa 50 (12 Quả)",
        "slug": "qua-cau-long-yonex-aerosensa-50",
        "description": "Cầu lông vũ ngỗng chuẩn thi đấu BWF World Tour. Đường bay ổn định tuyệt đối, độ bền cao và cảm giác tiếp cầu đầm tay.",
        "images": [IMG_SHUTTLE_1],
        "variants": [
            {"sku": "YNX-AS50-SP77", "name": "Ống 12 quả / Tốc độ 77", "price": Decimal("720000"), "stock": 40},
            {"sku": "YNX-AS50-SP78", "name": "Ống 12 quả / Tốc độ 78", "price": Decimal("720000"), "stock": 28},
        ],
    },
    # 11. Quả cầu lông Li-Ning A+60
    {
        "category_slug": "qua-cau-long",
        "brand_name": "Li-Ning",
        "name": "Ống Quả Cầu Lông Li-Ning A+60 (12 Quả)",
        "slug": "qua-cau-long-li-ning-a60",
        "description": "Lông vịt tuyển chọn kết hợp đế bần tự nhiên 2 lớp, bay đầm, ít tưa lông — lựa chọn kinh tế tối ưu cho câu lạc bộ phong trào.",
        "images": [IMG_SHUTTLE_1],
        "variants": [
            {"sku": "LN-A60-SP76", "name": "Ống 12 quả / Tốc độ 76", "price": Decimal("295000"), "stock": 65},
            {"sku": "LN-A60-COMBO5", "name": "Combo 5 ống (Tiết kiệm)", "price": Decimal("1420000"), "stock": 18},
        ],
    },
    # 12. Balo & Túi vợt Yonex Pro Racquet Bag 9PCS
    {
        "category_slug": "balo-tui-vot",
        "brand_name": "Yonex",
        "name": "Túi Vợt Cầu Lông Yonex Pro Racquet Bag 92429",
        "slug": "tui-vot-yonex-pro-racquet-bag-92429",
        "description": "Túi thi đấu 2 ngăn lớn sức chứa lên đến 9 cây vợt, có ngăn cách nhiệt bảo vệ cước vợt và ngăn đựng giày riêng biệt chống ẩm mốc.",
        "images": [IMG_BAG_1, IMG_BAG_2],
        "variants": [
            {"sku": "YNX-BAG92429-BLK", "name": "Bản 9 vợt / Đen Vàng", "price": Decimal("1950000"), "stock": 12},
            {"sku": "YNX-BAG92429-NVY", "name": "Bản 9 vợt / Xanh Navy Neon", "price": Decimal("1950000"), "stock": 4},  # Low stock!
        ],
    },
    # 13. Phụ kiện: Cước Yonex BG65 Titanium & Quấn cán AC102EX
    {
        "category_slug": "phu-kien",
        "brand_name": "Yonex",
        "name": "Bộ Cước Đan Vợt Yonex Exbolt 65 & Quấn Cán AC102EX",
        "slug": "cuoc-yonex-exbolt-65-va-quan-can-ac102ex",
        "description": "Cước Yonex Exbolt 65 đường kính 0.65mm cho âm thanh nổ cầu cực đã cùng độ bền vượt trội, đi kèm quấn cán Super Grap AC102EX thấm hút mồ hôi chống trơn.",
        "images": [IMG_ACC_1],
        "variants": [
            {"sku": "YNX-EXB65-WHT", "name": "Cước Exbolt 65 (Trắng)", "price": Decimal("185000"), "stock": 80},
            {"sku": "YNX-EXB65-YEL", "name": "Cước Exbolt 65 (Vàng Neon)", "price": Decimal("185000"), "stock": 60},
            {"sku": "YNX-AC102EX-3P", "name": "Vỉ 3 Quấn Cán AC102EX (Đen/Trắng)", "price": Decimal("145000"), "stock": 95},
        ],
    },
]

COUPONS_DATA = [
    {
        "code": "CAULONG10",
        "discount_type": "percent",
        "discount_value": Decimal("10"),
        "min_order_amount": Decimal("500000"),
        "max_uses": 200,
        "expires_at": datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=180),
        "is_active": True,
    },
    {
        "code": "FREESHIP",
        "discount_type": "fixed",
        "discount_value": Decimal("30000"),
        "min_order_amount": Decimal("200000"),
        "max_uses": 500,
        "expires_at": datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=180),
        "is_active": True,
    },
]


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        now = datetime.now(timezone.utc).replace(tzinfo=None)

        # 1. Seed Admin & Demo Customer
        admin = db.query(User).filter(User.email == "admin@badminton.vn").first()
        if not admin:
            admin = User(
                username="admin",
                email="admin@badminton.vn",
                password_hash=get_password_hash("Admin@123"),
                full_name="Quản Trị Viên SmashPro",
                phone="0901234567",
                address="88 Nguyễn Thị Minh Khai, Quận 1, TP. Hồ Chí Minh",
                role="admin",
                status="active",
                email_verified_at=now,
            )
            db.add(admin)
            print("[SEED] Created Admin: admin@badminton.vn / Admin@123")

        customer = db.query(User).filter(User.email == "khachhang@badminton.vn").first()
        if not customer:
            customer = User(
                username="khachhang",
                email="khachhang@badminton.vn",
                password_hash=get_password_hash("User@123"),
                full_name="Trần Hoàng Nam",
                phone="0987654321",
                address="245 Trần Hưng Đạo, Hải Châu, Đà Nẵng",
                role="customer",
                status="active",
                email_verified_at=now,
            )
            db.add(customer)
            db.flush()
            db.add(
                UserAddress(
                    user_id=customer.id,
                    receiver_name="Trần Hoàng Nam",
                    receiver_phone="0987654321",
                    shipping_address="245 Trần Hưng Đạo, Hải Châu, Đà Nẵng",
                    is_default=True,
                )
            )
            print("[SEED] Created Customer: khachhang@badminton.vn / User@123")

        db.commit()
        db.refresh(customer)

        # 2. Seed Categories
        cat_map: dict[str, Category] = {}
        for c_data in CATEGORIES_DATA:
            cat = db.query(Category).filter(Category.slug == c_data["slug"]).first()
            if not cat:
                cat = Category(**c_data)
                db.add(cat)
                db.flush()
                print(f"[SEED] Created Category: {cat.name}")
            cat_map[cat.slug] = cat

        # 3. Seed Brands
        brand_map: dict[str, Brand] = {}
        for b_data in BRANDS_DATA:
            brand = db.query(Brand).filter(Brand.name == b_data["name"]).first()
            if not brand:
                brand = Brand(**b_data)
                db.add(brand)
                db.flush()
                print(f"[SEED] Created Brand: {brand.name}")
            brand_map[brand.name] = brand

        db.commit()

        # 4. Seed Products, Images & Variants
        seeded_products: list[Product] = []
        for p_data in PRODUCTS_DATA:
            existing = db.query(Product).filter(Product.slug == p_data["slug"]).first()
            if existing:
                seeded_products.append(existing)
                continue
            prod = Product(
                category_id=cat_map[p_data["category_slug"]].id,
                brand_id=brand_map[p_data["brand_name"]].id,
                name=p_data["name"],
                slug=p_data["slug"],
                description=p_data["description"],
                is_active=True,
                images=[
                    ProductImage(image_url=url, sort_order=idx)
                    for idx, url in enumerate(p_data["images"])
                ],
                variants=[
                    ProductVariant(
                        sku=v["sku"],
                        name=v["name"],
                        price=v["price"],
                        stock=v["stock"],
                        is_active=True,
                    )
                    for v in p_data["variants"]
                ],
            )
            db.add(prod)
            db.flush()
            seeded_products.append(prod)
            print(f"[SEED] Created Product: {prod.name} ({len(p_data['variants'])} variants)")

        db.commit()

        # 5. Seed Coupons
        for cp in COUPONS_DATA:
            if not db.query(Coupon).filter(Coupon.code == cp["code"]).first():
                db.add(Coupon(**cp))
                print(f"[SEED] Created Coupon: {cp['code']}")
        db.commit()

        # 6. Seed Sample Reviews (if none exist)
        if db.query(Review).count() == 0 and seeded_products:
            sample_reviews = [
                (seeded_products[0].id, 5, "Vợt Astrox 100ZZ đập cầu cực kỳ uy lực, hàng chính hãng tem đầy đủ!"),
                (seeded_products[1].id, 5, "Axforce 90 thân dẻo vừa phải, trợ lực rất tốt cho đánh đôi."),
                (seeded_products[6].id, 5, "Giày Yonex 65Z3 đi siêu êm chân, bám thảm chắc nịch."),
            ]
            for pid, rating, comment in sample_reviews:
                db.add(
                    Review(
                        user_id=customer.id,
                        product_id=pid,
                        rating=rating,
                        comment=comment,
                        is_hidden=False,
                    )
                )
            db.commit()

        # 7. Seed 1 historical delivered order so Dashboard charts look alive immediately
        if db.query(Order).count() == 0 and seeded_products:
            first_v = db.query(ProductVariant).filter(ProductVariant.sku == "YNX-100ZZ-3UG5-RED").first()
            shoe_v = db.query(ProductVariant).filter(ProductVariant.sku == "YNX-65Z3-40-WHT").first()
            if first_v and shoe_v:
                total = Decimal(first_v.price) + Decimal(shoe_v.price)
                sample_order = Order(
                    order_code="SP-DEMO-0001",
                    user_id=customer.id,
                    receiver_name=customer.full_name or "Trần Hoàng Nam",
                    receiver_phone=customer.phone or "0987654321",
                    shipping_address=customer.address or "245 Trần Hưng Đạo, Đà Nẵng",
                    note="Đan sẵn cước Exbolt 65 mức 11kg",
                    shipping_fee=Decimal("0"),
                    discount_amount=Decimal("0"),
                    total_amount=total,
                    status="delivered",
                    items=[
                        OrderItem(
                            variant_id=first_v.id,
                            product_name=seeded_products[0].name,
                            variant_name=first_v.name,
                            price=first_v.price,
                            quantity=1,
                        ),
                        OrderItem(
                            variant_id=shoe_v.id,
                            product_name=seeded_products[6].name,
                            variant_name=shoe_v.name,
                            price=shoe_v.price,
                            quantity=1,
                        ),
                    ],
                )
                db.add(sample_order)
                db.flush()
                db.add(
                    Payment(
                        order_id=sample_order.id,
                        method="cod",
                        amount=total,
                        status="paid",
                        paid_at=now,
                    )
                )
                db.commit()
                print("[SEED] Created sample delivered order SP-DEMO-0001")

        print("[SEED] Hoàn tất khởi tạo dữ liệu chuẩn cho SmashPro Badminton Shop!")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
