import logging
import re
from decimal import Decimal
from typing import Optional
import httpx
from sqlalchemy.orm import Session, joinedload
from app.core.config import settings
from app.models.product import Product
from app.schemas.chatbot import ChatHistoryItem, ChatbotProductCard, ChatbotResponse

logger = logging.getLogger(__name__)


def _format_vnd(amount: Decimal) -> str:
    return f"{int(amount):,}₫".replace(",", ".")


def _parse_price_constraints(text: str) -> tuple[Optional[Decimal], Optional[Decimal]]:
    """Extract Vietnamese price range expressions like 'dưới 2 triệu', 'từ 1tr đến 2.5tr', '1500k'."""
    t = text.lower().replace(",", ".")

    def to_vnd(num_str: str, unit: str) -> Decimal:
        val = Decimal(num_str)
        if unit in ("tr", "triệu", "trieu", "m"):
            return val * Decimal("1000000")
        if unit in ("k", "ngàn", "nghin", "nghìn"):
            return val * Decimal("1000")
        return val if val >= 10000 else val * Decimal("1000000")

    range_match = re.search(
        r"(?:từ|tu)\s*(\d+(?:\.\d+)?)\s*(tr|triệu|trieu|k|m)?\s*(?:đến|den|-|tới|toi)\s*(\d+(?:\.\d+)?)\s*(tr|triệu|trieu|k|m)?",
        t,
    )
    if range_match:
        u1 = range_match.group(2) or range_match.group(4) or "tr"
        u2 = range_match.group(4) or u1
        return to_vnd(range_match.group(1), u1), to_vnd(range_match.group(3), u2)

    under_match = re.search(
        r"(?:dưới|duoi|tầm|tam|khoảng|khoang|tối đa|toi da|<)\s*(\d+(?:\.\d+)?)\s*(tr|triệu|trieu|k|m)?",
        t,
    )
    if under_match:
        val = to_vnd(under_match.group(1), under_match.group(2) or "tr")
        if "tầm" in under_match.group(0) or "khoảng" in under_match.group(0):
            return val * Decimal("0.7"), val * Decimal("1.3")
        return None, val

    over_match = re.search(
        r"(?:trên|tren|từ|tu|>)\s*(\d+(?:\.\d+)?)\s*(tr|triệu|trieu|k|m)?",
        t,
    )
    if over_match:
        return to_vnd(over_match.group(1), over_match.group(2) or "tr"), None

    return None, None


def _detect_category_slug(text: str) -> Optional[str]:
    t = text.lower()
    if any(k in t for k in ["mũ", "mu ", "nón", "non ", "fedora", "lưỡi trai", "cap", "beret"]):
        return "mu-non"
    if any(k in t for k in ["ví", "vi ", "bóp", "bop", "cardholder", "đựng thẻ", "bifold"]):
        return "vi-da"
    if any(k in t for k in ["nịt", "nit", "thắt lưng", "that lung", "dây lưng", "day lung", "belt"]):
        return "nit-that-lung"
    return None


def _to_card(p: Product) -> ChatbotProductCard:
    return ChatbotProductCard(
        id=p.id,
        name=p.name,
        slug=p.slug,
        category_name=p.category.name if p.category else "Phụ kiện",
        price=p.price,
        material=p.material,
        color=p.color,
        stock=p.stock,
        image_url=p.image_url,
    )


def _select_relevant_products(db: Session, message: str, limit: int = 3) -> list[Product]:
    query = (
        db.query(Product)
        .options(joinedload(Product.category))
        .filter(Product.is_active.is_(True), Product.stock > 0)
    )

    cat_slug = _detect_category_slug(message)
    min_price, max_price = _parse_price_constraints(message)
    t = message.lower()

    all_products = query.all()
    scored: list[tuple[int, Product]] = []

    for p in all_products:
        score = 0
        if cat_slug:
            if p.category and p.category.slug == cat_slug:
                score += 10
            else:
                continue

        if min_price is not None and p.price < min_price:
            continue
        if max_price is not None and p.price > max_price:
            continue

        haystack = f"{p.name} {p.description} {p.material} {p.color}".lower()
        for kw in ["da thật", "da bò", "da bê", "da lộn", "len", "cashmere", "saffiano", "veg-tan", "epsom"]:
            if kw in t and kw in haystack:
                score += 5
        for kw in ["đen", "nâu", "vàng", "xám"]:
            if kw in t and kw in haystack:
                score += 3
        if any(k in t for k in ["công sở", "suit", "vest", "lịch lãm", "tiệc"]):
            if any(k in haystack for k in ["vest", "suit", "công sở", "saffiano", "đảo mặt", "bê pháp", "epsom"]):
                score += 4
        if p.is_featured:
            score += 1

        scored.append((score, p))

    if not scored:
        # Fallback: relax price filter if category matched, else return featured items
        fallback = [
            p for p in all_products
            if (not cat_slug or (p.category and p.category.slug == cat_slug))
        ]
        fallback.sort(key=lambda x: (not x.is_featured, x.price))
        return fallback[:limit]

    if any(k in t for k in ["rẻ", "tiết kiệm", "giá thấp"]):
        scored.sort(key=lambda pair: (-pair[0], pair[1].price))
    elif any(k in t for k in ["cao cấp", "đắt", "sang nhất", "xịn"]):
        scored.sort(key=lambda pair: (-pair[0], -pair[1].price))
    else:
        scored.sort(key=lambda pair: (-pair[0], pair[1].price))

    return [p for _, p in scored[:limit]]


def _build_smart_db_reply(message: str, products: list[Product]) -> ChatbotResponse:
    t = message.lower()
    cat_slug = _detect_category_slug(message)
    min_price, max_price = _parse_price_constraints(message)

    quick_replies = [
        "Gợi ý ví da thật dưới 2 triệu",
        "Tư vấn thắt lưng phối với suit",
        "Xem các mẫu mũ nổi bật",
        "Phối bộ phụ kiện làm quà tặng",
    ]

    if any(g in t for g in ["xin chào", "hello", "hi ", "chào shop", "chào bạn"]) and not cat_slug and max_price is None:
        return ChatbotResponse(
            reply=(
                "Chào bạn đến với **Atelier Noir**! Mình là trợ lý tư vấn phụ kiện da & thời trang cao cấp. "
                "Bạn đang tìm **Mũ (Nón)**, **Ví da** hay **Nịt (Thắt lưng)**? Hãy cho mình biết tầm giá hoặc phong cách phối đồ để mình lọc mẫu chuẩn nhất từ kho nhé."
            ),
            suggested_products=[_to_card(p) for p in products],
            mode="smart_db",
            quick_replies=quick_replies,
        )

    if any(k in t for k in ["phối đồ", "quà tặng", "combo", "set"]):
        intro = (
            "Để phối phụ kiện theo tinh thần tối giản sang trọng của **Atelier Noir**, nguyên tắc vàng là đồng bộ sắc độ da và kim loại khóa "
            "(ví dụ: thắt lưng da bò nâu Cognac đi cùng ví ngang Veg-Tan, hoặc bộ đen nhám kết hợp khóa vàng đồng). "
            "Dưới đây là những mẫu đang có sẵn rất dễ phối:"
        )
    elif cat_slug or min_price is not None or max_price is not None:
        criteria = []
        if cat_slug == "mu-non":
            criteria.append("dòng **Mũ (Nón)**")
        elif cat_slug == "vi-da":
            criteria.append("dòng **Ví da**")
        elif cat_slug == "nit-that-lung":
            criteria.append("dòng **Nịt (Thắt lưng)**")
        if min_price and max_price:
            criteria.append(f"tầm giá {_format_vnd(min_price)} – {_format_vnd(max_price)}")
        elif max_price:
            criteria.append(f"ngân sách dưới {_format_vnd(max_price)}")
        elif min_price:
            criteria.append(f"từ {_format_vnd(min_price)} trở lên")

        intro = f"Dựa trên nhu cầu {', '.join(criteria)}, hiện kho Atelier Noir có {len(products)} lựa chọn nổi bật nhất dành cho bạn:"
    else:
        intro = "Dưới đây là những thiết kế phụ kiện tiêu biểu đang sẵn hàng tại **Atelier Noir** mà bạn có thể tham khảo:"

    lines = [intro]
    for p in products:
        lines.append(
            f"• **{p.name}** — {_format_vnd(p.price)} ({p.material}, màu {p.color}, còn {p.stock} sản phẩm)."
        )
    lines.append("Bạn có thể bấm trực tiếp vào thẻ sản phẩm bên dưới để xem chi tiết hoặc thêm vào giỏ hàng nhé!")

    return ChatbotResponse(
        reply="\n".join(lines),
        suggested_products=[_to_card(p) for p in products],
        mode="smart_db",
        quick_replies=quick_replies,
    )


async def _call_ai_provider(
    message: str,
    history: list[ChatHistoryItem],
    catalog_products: list[Product],
) -> Optional[str]:
    api_key = settings.AI_API_KEY.strip()
    if not api_key:
        return None

    catalog_text = "\n".join(
        f"- [ID:{p.id}] {p.name} | Danh mục: {p.category.name if p.category else ''} | "
        f"Giá: {_format_vnd(p.price)} | Chất liệu: {p.material} | Màu: {p.color} | Tồn kho: {p.stock}"
        for p in catalog_products
    )

    system_prompt = (
        "Bạn là chuyên viên tư vấn thời trang cao cấp của thương hiệu Atelier Noir (chuyên Mũ/Nón, Ví da, Nịt/Thắt lưng). "
        "Phong cách giao tiếp: lịch thiệp, súc tích, tinh tế bằng tiếng Việt. "
        "CHỈ tư vấn dựa trên danh sách sản phẩm có sẵn sau đây, tuyệt đối không bịa sản phẩm hay giá:\n"
        f"{catalog_text}\n"
        "Trả lời ngắn gọn (3-5 câu), nêu rõ tên sản phẩm, giá và gợi ý phối đồ thực tế."
    )

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            # Auto-detect OpenAI key vs Google Gemini key
            if api_key.startswith("sk-"):
                messages = [{"role": "system", "content": system_prompt}]
                for h in history[-6:]:
                    messages.append({"role": h.role, "content": h.content})
                messages.append({"role": "user", "content": message})

                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={"model": settings.AI_MODEL or "gpt-4o-mini", "messages": messages, "temperature": 0.6},
                )
                resp.raise_for_status()
                return resp.json()["choices"][0]["message"]["content"].strip()

            # Default: Google Gemini API
            model = settings.AI_MODEL or "gemini-2.5-flash"
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
            contents = []
            for h in history[-6:]:
                contents.append({
                    "role": "user" if h.role == "user" else "model",
                    "parts": [{"text": h.content}],
                })
            contents.append({"role": "user", "parts": [{"text": message}]})

            resp = await client.post(
                url,
                json={
                    "system_instruction": {"parts": [{"text": system_prompt}]},
                    "contents": contents,
                    "generationConfig": {"temperature": 0.6, "maxOutputTokens": 450},
                },
            )
            resp.raise_for_status()
            data = resp.json()
            return data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except Exception as exc:
        logger.warning("[CHATBOT] AI provider error (%s), falling back to Smart DB advisor.", exc)
        return None


async def generate_chatbot_response(
    db: Session,
    message: str,
    history: list[ChatHistoryItem],
) -> ChatbotResponse:
    relevant_products = _select_relevant_products(db, message, limit=3)

    if settings.AI_API_KEY.strip():
        all_active = (
            db.query(Product)
            .options(joinedload(Product.category))
            .filter(Product.is_active.is_(True), Product.stock > 0)
            .all()
        )
        ai_reply = await _call_ai_provider(message, history, all_active)
        if ai_reply:
            return ChatbotResponse(
                reply=ai_reply,
                suggested_products=[_to_card(p) for p in relevant_products],
                mode="ai",
                quick_replies=[
                    "Tư vấn thêm theo tầm giá",
                    "Cách bảo quản da bò thật",
                    "Gợi ý phối đồ đi tiệc",
                ],
            )

    return _build_smart_db_reply(message, relevant_products)
