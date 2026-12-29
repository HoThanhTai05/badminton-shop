from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload
from app.api.deps import get_optional_current_user
from app.core.database import get_db
from app.models.chat import ChatConversation
from app.models.user import User
from app.schemas.chatbot import ChatbotMessageOut, ChatbotRequest, ChatbotResponse
from app.services.chatbot_service import generate_chatbot_response

router = APIRouter(prefix="/chatbot", tags=["AI Badminton Advisor"])


@router.post("", response_model=ChatbotResponse)
async def chat_with_advisor(
    payload: ChatbotRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    return await generate_chatbot_response(
        db=db,
        message=payload.message,
        session_id=payload.session_id,
        user_id=current_user.id if current_user else None,
        history=payload.history,
    )


@router.get("/history/{session_id}", response_model=list[ChatbotMessageOut])
def get_chat_history(
    session_id: str,
    db: Session = Depends(get_db),
):
    conv = (
        db.query(ChatConversation)
        .options(joinedload(ChatConversation.messages))
        .filter(ChatConversation.session_id == session_id)
        .first()
    )
    if not conv:
        return []
    return [ChatbotMessageOut.model_validate(m) for m in conv.messages]
