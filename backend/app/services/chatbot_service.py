import logging
import re
import uuid
from decimal import Decimal
from typing import Optional
import httpx
from sqlalchemy.orm import Session, joinedload
from app.core.config import settings
from app.models.chat import ChatConversation, ChatMessage
from app.models.product import Product
from app.schemas.chatbot import ChatHistoryItem, ChatbotProductCard, ChatbotResponse

logger = logging.getLogger(__name__)


def _format_vnd(amount: Decimal) -> str:
    return f"{int(amount):,}₫".replace(",", ".")


def _parse_price_constraints(text: str) -> tuple[Optional[Decimal], Optional[Decimal]]:
    """Extract Vietnamese price range expressions like 'dưới 2 triệu', 'từ 1tr đến 3tr', '500k'."""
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
    if any(k in t for k in ["vợt", "vot", "racket", "astrox", "axforce", "ryuga", "nanoflare", "3u", "4u", "5u", "thiên công", "phản tạt"]):
        return "vot-cau-long"
    if any(k in t for k in ["giày", "giay", "shoe", "65z", "size 39", "size 40", "size 41", "size 42", "size 43"]):
        return "giay-cau-long"
    if any(k in t for k in ["quả cầu", "qua cau", "ống cầu", "ong cau", "shuttlecock", "lông vũ", "long vu", "cầu lông"]):
        if "vợt" not in t and "giày" not in t and "túi" not in t and "balo" not in t:
            if any(k in t for k in ["quả cầu", "qua cau", "ống cầu", "ong cau", "lông vũ", "as-50", "shuttle"]):
                return "qua-cau-long"
    if any(k in t for k in ["balo", "túi", "tui", "bao vợt", "bao vot", "bag"]):
        return "balo-tui-vot"
    if any(k in t for k in ["cước", "cuoc", "quấn cán", "quan can", "grip", "bg65", "exbolt", "phụ kiện", "phu kien", "đan vợt"]):
        return "phu-kien"
    return None


def _detect_brand_name(text: str) -> Optional[str]:
    t = text.lower()
    for b in ["yonex", "li-ning", "lining", "victor", "mizuno"]:
        if b in t:
            return "li-ning" if b == "lining" else b
    return None


def _product_price_stock(p: Product) -> tuple[Decimal, int, Optional[str]]:
    active_variants = [v for v in p.variants if v.is_active]
    if not active_variants:
        return Decimal("0"), 0, None
    min_price = min(Decimal(v.price) for v in active_variants)
    total_stock = sum(v.stock for v in active_variants)
    in_stock = [v for v in active_variants if v.stock > 0]
    sample_variant = in_stock[0].name if in_stock else active_variants[0].name
    return min_price, total_stock, sample_variant


def _to_card(p: Product) -> ChatbotProductCard:
    min_price, total_stock, sample_variant = _product_price_stock(p)
    thumb = p.images[0].image_url if p.images else None
    return ChatbotProductCard(
        id=p.id,
        name=p.name,
        slug=p.slug,
        category_name=p.category.name if p.category else "Dụng cụ cầu lông",
        brand_name=p.brand.name if p.brand else "",
        min_price=min_price,
        total_stock=total_stock,
        image_url=thumb,
        sample_variant=sample_variant,
    )


def _select_relevant_products(db: Session, message: str, limit: int = 3) -> list[Product]:
    all_products = (
        db.query(Product)
        .options(
            joinedload(Product.category),
            joinedload(Product.brand),
            joinedload(Product.variants),
            joinedload(Product.images),
        )
        .filter(Product.is_active.is_(True))
        .all()
    )

    cat_slug = _detect_category_slug(message)
    brand_kw = _detect_brand_name(message)
    min_price, max_price = _parse_price_constraints(message)
    t = message.lower()

    scored: list[tuple[int, Decimal, Product]] = []

    for p in all_products:
        p_min_price, p_stock, _ = _product_price_stock(p)
        if p_stock <= 0 or p_min_price <= 0:
            continue

        score = 0
        if cat_slug:
            if p.category and p.category.slug == cat_slug:
                score += 12
            else:
                continue

        if brand_kw:
            if p.brand and brand_kw in p.brand.name.lower():
                score += 10
            else:
                continue

        if min_price is not None and p_min_price < min_price:
            continue
        if max_price is not None and p_min_price > max_price:
            continue

        variant_text = " ".join(v.name for v in p.variants)
        haystack = f"{p.name} {p.description or ''} {p.brand.name if p.brand else ''} {variant_text}".lower()

        for kw in ["3u", "4u", "5u", "tấn công", "thiên công", "smash", "toàn diện", "phản tạt", "nhẹ", "người mới", "chuyên nghiệp", "êm", "bám sân"]:
            if kw in t and kw in haystack:
                score += 5
        if any(k in t for k in ["công", "đập cầu", "nặng đầu"]) and any(k in haystack for k in ["tấn công", "nặng đầu", "astrox", "axforce", "ryuga"]):
            score += 6
        if any(k in t for k in ["người mới", "dễ chơi", "nhẹ", "nữ"]) and any(k in haystack for k in ["4u", "5u", "dễ chơi", "linh hoạt", "nanoflare"]):
            score += 6

        scored.append((score, p_min_price, p))

    if not scored:
        fallback = [
            p for p in all_products
            if _product_price_stock(p)[1] > 0
            and (not cat_slug or (p.category and p.category.slug == cat_slug))
        ]
        fallback.sort(key=lambda x: _product_price_stock(x)[0])
        return fallback[:limit]

    if any(k in t for k in ["rẻ", "tiết kiệm", "sinh viên", "giá thấp"]):
        scored.sort(key=lambda item: (-item[0], item[1]))
    elif any(k in t for k in ["cao cấp", "pro", "chuyên nghiệp", "xịn"]):
        scored.sort(key=lambda item: (-item[0], -item[1]))
    else:
        scored.sort(key=lambda item: (-item[0], item[1]))

    return [p for _, _, p in scored[:limit]]


def _build_smart_db_reply(session_id: str, message: str, products: list[Product]) -> ChatbotResponse:
    t = message.lower()
    cat_slug = _detect_category_slug(message)
    brand_kw = _detect_brand_name(message)
    min_price, max_price = _parse_price_constraints(message)

    quick_replies = [
        "Tư vấn vợt thiên công 4U",
        "Gợi ý giày cầu lông Yonex êm chân",
        "Vợt cho người mới chơi dưới 2 triệu",
        "Gợi ý cước đan vợt & quấn cán",
    ]

    if any(g in t for g in ["xin chào", "hello", "hi ", "chào shop", "chào bạn"]) and not cat_slug and not brand_kw and max_price is None:
        return ChatbotResponse(
            session_id=session_id,
            reply=(
                "Chào bạn đến với **SmashPro Badminton**! 🏸 Mình là trợ lý AI chuyên tư vấn dụng cụ cầu lông. "
                "Bạn đang tìm **Vợt cầu lông** (3U/4U, công hay toàn diện), **Giày cầu lông**, **Quả cầu**, **Balo** hay **Cước/Quấn cán**? "
                "Hãy cho mình biết lối đánh và ngân sách để mình đề xuất mẫu chuẩn nhất từ kho nhé!"
            ),
            suggested_products=[_to_card(p) for p in products],
            mode="smart_db",
            quick_replies=quick_replies,
        )

    criteria = []
    cat_labels = {
        "vot-cau-long": "Vợt cầu lông",
        "giay-cau-long": "Giày cầu lông",
        "qua-cau-long": "Quả cầu lông",
        "balo-tui-vot": "Balo & Túi vợt",
        "phu-kien": "Phụ kiện cầu lông",
    }
    if cat_slug in cat_labels:
        criteria.append(f"**{cat_labels[cat_slug]}**")
    if brand_kw:
        criteria.append(f"hãng **{brand_kw.upper()}**")
    if min_price and max_price:
        criteria.append(f"tầm giá {_format_vnd(min_price)} – {_format_vnd(max_price)}")
    elif max_price:
        criteria.append(f"ngân sách dưới {_format_vnd(max_price)}")
    elif min_price:
        criteria.append(f"từ {_format_vnd(min_price)} trở lên")

    if criteria:
        intro = f"Dựa trên yêu cầu {', '.join(criteria)}, kho **SmashPro** gợi ý {len(products)} sản phẩm nổi bật nhất:"
    else:
        intro = "Dưới đây là những dụng cụ cầu lông nổi bật đang sẵn hàng tại **SmashPro Badminton**:"

    lines = [intro]
    for p in products:
        min_p, stock, sample_v = _product_price_stock(p)
        brand_label = p.brand.name if p.brand else ""
        lines.append(
            f"• **{p.name}** ({brand_label}) — từ {_format_vnd(min_p)} | Phân loại tiêu biểu: {sample_v} (còn {stock} sp)."
        )
    lines.append("Bấm trực tiếp vào thẻ sản phẩm bên dưới để chọn thông số (3U/4U, size giày) và đặt hàng nhanh nhé!")

    return ChatbotResponse(
        session_id=session_id,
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

    catalog_lines = []
    for p in catalog_products:
        min_p, total_stock, _ = _product_price_stock(p)
        if total_stock <= 0:
            continue
        variants_str = ", ".join(
            f"{v.name} ({_format_vnd(v.price)}, tồn {v.stock})"
            for v in p.variants
            if v.is_active and v.stock > 0
        )
        catalog_lines.append(
            f"- {p.name} | Hãng: {p.brand.name if p.brand else ''} | "
            f"Danh mục: {p.category.name if p.category else ''} | Biến thể: {variants_str}"
        )

    system_prompt = (
        "Bạn là SmashPro AI Coach — trợ lý AI thông minh, thân thiện của cửa hàng cầu lông SmashPro Badminton. "
        "Hãy trò chuyện tự nhiên, hỏi gì đáp nấy bằng tiếng Việt như một chuyên gia thực thụ: "
        "có thể giới thiệu bản thân, giải đáp mọi kiến thức cầu lông (kỹ thuật, luật chơi, cách chọn 3U/4U, mức căng cước, tập luyện...) cũng như các câu hỏi đời thường khác. "
        "Khi khách hỏi mua hàng hoặc nhờ tư vấn dụng cụ, CHỈ gợi ý các sản phẩm có thật trong kho sau đây, tuyệt đối không bịa giá hay sản phẩm:\n"
        + "\n".join(catalog_lines)
        + "\nTrả lời tự nhiên, rõ ràng; nếu khách chỉ chào hỏi hoặc hỏi kiến thức chung thì không cần liệt kê sản phẩm."
    )

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            if api_key.startswith("sk-"):
                messages = [{"role": "system", "content": system_prompt}]
                for h in history[-6:]:
                    messages.append({"role": h.role, "content": h.content})
                messages.append({"role": "user", "content": message})

                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={
                        "model": settings.AI_MODEL or "gpt-4o-mini",
                        "messages": messages,
                        "temperature": 0.7,
                    },
                )
                resp.raise_for_status()
                return resp.json()["choices"][0]["message"]["content"].strip()

            model = settings.AI_MODEL or "gemini-3.5-flash-lite"
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            contents = []
            for h in history[-6:]:
                contents.append({
                    "role": "user" if h.role == "user" else "model",
                    "parts": [{"text": h.content}],
                })
            contents.append({"role": "user", "parts": [{"text": message}]})

            resp = await client.post(
                url,
                headers={"x-goog-api-key": api_key},
                json={
                    "system_instruction": {"parts": [{"text": system_prompt}]},
                    "contents": contents,
                    "generationConfig": {"temperature": 0.7, "maxOutputTokens": 1024},
                },
            )
            if resp.status_code != 200:
                logger.warning("[CHATBOT] Google API response (%s): %s", resp.status_code, resp.text)
            resp.raise_for_status()
            data = resp.json()
            return data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except Exception as exc:
        logger.warning("[CHATBOT] AI provider error (%s), falling back to Smart DB advisor.", exc)
        return None


def get_or_create_conversation(
    db: Session,
    session_id: Optional[str],
    user_id: Optional[int],
) -> ChatConversation:
    sid = (session_id or "").strip() or f"sess_{uuid.uuid4().hex[:16]}"
    conv = db.query(ChatConversation).filter(ChatConversation.session_id == sid).first()
    if not conv:
        conv = ChatConversation(session_id=sid, user_id=user_id)
        db.add(conv)
        db.commit()
        db.refresh(conv)
    elif user_id and not conv.user_id:
        conv.user_id = user_id
        db.commit()
        db.refresh(conv)
    return conv


async def generate_chatbot_response(
    db: Session,
    message: str,
    session_id: Optional[str],
    user_id: Optional[int],
    history: list[ChatHistoryItem],
) -> ChatbotResponse:
    conv = get_or_create_conversation(db, session_id, user_id)

    # Load DB history if caller didn't pass history
    effective_history = history
    if not effective_history and conv.messages:
        effective_history = [
            ChatHistoryItem(role=m.sender, content=m.content)
            for m in conv.messages[-8:]
        ]

    # Save user message to chat_messages
    db.add(ChatMessage(conversation_id=conv.id, sender="user", content=message))
    db.commit()

    relevant_products = _select_relevant_products(db, message, limit=3)

    response_obj: ChatbotResponse
    if settings.AI_API_KEY.strip():
        all_active = (
            db.query(Product)
            .options(
                joinedload(Product.category),
                joinedload(Product.brand),
                joinedload(Product.variants),
                joinedload(Product.images),
            )
            .filter(Product.is_active.is_(True))
            .all()
        )
        ai_reply = await _call_ai_provider(message, effective_history, all_active)
        if ai_reply:
            response_obj = ChatbotResponse(
                session_id=conv.session_id,
                reply=ai_reply,
                suggested_products=[_to_card(p) for p in relevant_products],
                mode="ai",
                quick_replies=[
                    "Tư vấn mức căng cước phù hợp",
                    "Chọn vợt 3U hay 4U?",
                    "Gợi ý giày Yonex bán chạy",
                ],
            )
        else:
            response_obj = _build_smart_db_reply(conv.session_id, message, relevant_products)
    else:
        response_obj = _build_smart_db_reply(conv.session_id, message, relevant_products)

    # Save assistant message to chat_messages
    db.add(ChatMessage(conversation_id=conv.id, sender="assistant", content=response_obj.reply))
    db.commit()

    return response_obj
