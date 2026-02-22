from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models import ChatMessage
from schemas import ChatMessageCreate, ChatMessageResponse
from tags import auto_tag_if_applicable
from auth import validate_session
import logging_config

router = APIRouter(prefix="/chat", tags=["Chat"])
logger = logging_config.get_logger("chat")

@router.post("/send", response_model=ChatMessageResponse)
def send_message(
    request: ChatMessageCreate, 
    session: dict = Depends(validate_session),
    db: Session = Depends(get_db)
):
    user_id = session["user_id"]
    user_role = session["role"]
            
    new_msg = ChatMessage(
        user_id=user_id,
        role=user_role,
        message=request.message
    )
    db.add(new_msg)
    db.commit()
    db.refresh(new_msg)

    # Auto tagging
    tag = auto_tag_if_applicable(db, request.message, user_role)
    if tag:
        # Just log it man
        pass

    return new_msg

@router.get("/history", response_model=List[ChatMessageResponse])
def get_history(db: Session = Depends(get_db)):
    messages = db.query(ChatMessage).order_by(ChatMessage.timestamp.asc()).all()
    return messages
