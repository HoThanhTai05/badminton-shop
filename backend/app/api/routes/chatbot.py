from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.chatbot import ChatbotRequest, ChatbotResponse
from app.services.chatbot_service import generate_chatbot_response

router = APIRouter(prefix="/chatbot", tags=["Chatbot"])


@router.post("", response_model=ChatbotResponse)
async def chat_with_advisor(
    payload: ChatbotRequest,
    db: Session = Depends(get_db),
):
    return await generate_chatbot_response(
        db=db,
        message=payload.message,
        history=payload.history,
    )
