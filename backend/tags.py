from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import TeacherTag, ChatMessage
from schemas import MarkTopicRequest
from auth import validate_session
import logging_config
import os
import google.generativeai as genai

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
    extraction_model = genai.GenerativeModel("gemini-1.5-flash") # Use flash for fast extraction
else:
    extraction_model = None

router = APIRouter(prefix="/tags", tags=["Tags"])
logger = logging_config.get_logger("tags")

def is_teacher_message_important(text: str) -> bool:
    text_lower = text.lower()
    has_not_exam = "not" in text_lower and "exam" in text_lower
    has_will_come = "will come" in text_lower or "important" in text_lower
    return has_not_exam or has_will_come

def extract_topic_llm(text: str) -> str:
    if extraction_model:
        try:
            prompt = f"Extract only the core academic topic (1-4 words) from this teacher's message. Do not include extra conversational text like 'hey guys' or 'will come in exam'. Return ONLY the topic. Message: '{text}'"
            response = extraction_model.generate_content(prompt)
            if response.text:
                return response.text.strip().replace('"', '').replace("'", "")
        except Exception as e:
            logger.error(f"Topic extraction failed: {e}")
            
    # Fallback
    words = text.split()
    if len(words) > 3:
        return " ".join(words[:4]) + "..."
    return text

def auto_tag_if_applicable(db: Session, message_text: str, role: str):
    if role != "teacher":
        return None
    
    if is_teacher_message_important(message_text):
        topic = extract_topic_llm(message_text)
        
        text_lower = message_text.lower()
        if "not" in text_lower and "exam" in text_lower:
            exam_relevance = False
            importance = "skip"
        else:
            exam_relevance = True
            importance = "high"
            
        new_tag = TeacherTag(
            topic=topic,
            exam_relevance=exam_relevance,
            importance=importance,
            source_message=message_text
        )
        db.add(new_tag)
        db.commit()
        logger.info(f"Memory captured automatically: {topic} (Importance: {importance})")
        return new_tag
    return None

@router.post("/mark_topic")
def mark_topic(request: MarkTopicRequest, session: dict = Depends(validate_session), db: Session = Depends(get_db)):
    new_tag = TeacherTag(
        topic=request.topic,
        exam_relevance=request.exam_relevance,
        importance=request.importance,
        source_message=request.source_message
    )
    db.add(new_tag)
    db.commit()
    logger.info(f"Manual memory captured: {request.topic}")
    return {"status": "success", "topic": request.topic}
