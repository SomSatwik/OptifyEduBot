from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from models import TeacherTag, ChatMessage
from schemas import AnalyticsResponse
import logging_config
import re

router = APIRouter(prefix="/analytics", tags=["Analytics"])
logger = logging_config.get_logger("analytics")

# Since we don't store individual question confidence in SQLite yet in our models (we just log it),
# we will construct analytics mostly from what we have, and parse the log file if needed.
# For demo purposes, we will return some synthetic/extrapolated aggregated data or count tags and chat messages.

def count_log_events(search_term: str) -> int:
    try:
        count = 0
        with open("logs/app.log", "r") as f:
            for line in f:
                if search_term in line:
                    count += 1
        return count
    except FileNotFoundError:
        return 0

@router.get("/", response_model=AnalyticsResponse)
def get_analytics(db: Session = Depends(get_db)):
    
    teacher_tags = db.query(TeacherTag).all()
    teacher_tag_count = len(teacher_tags)
    
    # Calculate most marked topics
    # Group by Topic
    topic_counts = {}
    for tag in teacher_tags:
        topic_counts[tag.topic] = topic_counts.get(tag.topic, 0) + 1
        
    sorted_topics = sorted(topic_counts.items(), key=lambda x: x[1], reverse=True)
    most_marked_topics = [t[0] for t in sorted_topics[:3]]
    
    # We extract HIGH/MEDIUM/REFUSALS from our logs since the prompt says 
    # "Compute from SQLite logs" but we set up python `logging` for "Refusals events" and "Similarity scores"
    # To keep it robust, we count log lines:
    high_conf_count = count_log_events("confidence HIGH")
    medium_conf_count = count_log_events("confidence MEDIUM")
    refusals_count = count_log_events("Refusal for question")
    total_questions = high_conf_count + medium_conf_count + refusals_count
    
    # Fallback to chat message count if no questions yet
    if total_questions == 0:
        student_msgs = db.query(ChatMessage).filter(ChatMessage.role == "student").count()
        # Mock some analytics if empty for the demo's visual appeal
        return AnalyticsResponse(
            total_questions=student_msgs,
            high_confidence=0,
            medium_confidence=0,
            refusals=0,
            most_marked_topics=most_marked_topics,
            teacher_tag_count=teacher_tag_count
        )
        
    return AnalyticsResponse(
        total_questions=total_questions,
        high_confidence=high_conf_count,
        medium_confidence=medium_conf_count,
        refusals=refusals_count,
        most_marked_topics=most_marked_topics,
        teacher_tag_count=teacher_tag_count
    )
