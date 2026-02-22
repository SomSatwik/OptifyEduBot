from sqlalchemy import Column, Integer, String, Boolean, DateTime
from datetime import datetime
from database import Base

class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True)
    role = Column(String)  # "student" or "teacher" or "ai"
    message = Column(String)
    timestamp = Column(DateTime, default=datetime.utcnow)

class TeacherTag(Base):
    __tablename__ = "teacher_tags"

    id = Column(Integer, primary_key=True, index=True)
    topic = Column(String, index=True)
    exam_relevance = Column(Boolean, default=False)
    importance = Column(String)  # "high", "medium", "low"
    source_message = Column(String)
    timestamp = Column(DateTime, default=datetime.utcnow)

class StudentQuestion(Base):
    __tablename__ = "student_questions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True)
    question = Column(String)
    answer = Column(String)
    confidence_level = Column(String, default="LOW")
    timestamp = Column(DateTime, default=datetime.utcnow)

class KnowledgeDocument(Base):
    __tablename__ = "knowledge_documents"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, index=True)
    doc_type = Column(String) # 'syllabus' or 'ocr'
    preview_text = Column(String)
    file_url = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
