from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class LoginRequest(BaseModel):
    username: str
    role: str

class LoginResponse(BaseModel):
    user_id: str
    username: str
    role: str

class ChatMessageCreate(BaseModel):
    message: str

class ChatMessageResponse(BaseModel):
    id: int
    user_id: str
    role: str
    message: str
    timestamp: datetime

    class Config:
        from_attributes = True

class MarkTopicRequest(BaseModel):
    topic: str
    exam_relevance: bool
    importance: str
    source_message: Optional[str] = None

class AskRequest(BaseModel):
    question: str
    mode: str = "quick"

class AskResponse(BaseModel):
    answer: Optional[str] = None
    confidence_score: float
    confidence_level: str
    confidence_reason: Optional[str] = None
    exam_note: Optional[str] = None
    used_teacher_tag: bool = False
    refusal: bool = False
    message: Optional[str] = None

class AnalyticsResponse(BaseModel):
    total_questions: int
    high_confidence: int
    medium_confidence: int
    refusals: int
    most_marked_topics: List[str]
    teacher_tag_count: int

class StudentQuestionResponse(BaseModel):
    id: int
    user_id: str
    question: str
    answer: str
    confidence_level: str
    timestamp: datetime

    class Config:
        from_attributes = True

class KnowledgeDocumentResponse(BaseModel):
    id: int
    filename: str
    doc_type: str
    preview_text: str
    file_url: Optional[str] = None
    timestamp: datetime

    class Config:
        from_attributes = True
