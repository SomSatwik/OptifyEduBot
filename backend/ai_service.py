import os
os.environ["ANONYMIZED_TELEMETRY"] = "False"
from fastapi import APIRouter, HTTPException, Depends, Header
from sqlalchemy.orm import Session
import chromadb
import google.generativeai as genai

from schemas import AskRequest, AskResponse, StudentQuestionResponse
from database import get_db
from models import TeacherTag, StudentQuestion
from auth import validate_session
import logging_config

router = APIRouter(prefix="/ask", tags=["Ask AI"])
logger = logging_config.get_logger("ai_service")

chroma_client = chromadb.PersistentClient(path="./data/chroma")
syllabus_collection = chroma_client.get_or_create_collection(name="syllabus")
ocr_collection = chroma_client.get_or_create_collection(name="ocr_notes")

# Initialize Gemini Client
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
    model = genai.GenerativeModel("gemma-3-1b-it")
else:
    logger.warning("GEMINI_API_KEY is missing!")
    model = None

@router.post("/", response_model=AskResponse)
def ask_ai(
    request: AskRequest, 
    session: dict = Depends(validate_session),
    db: Session = Depends(get_db)
):
    user_id = session["user_id"]
    question = request.question
    mode = request.mode
    
    # 1. Retrieve from Syllabus and OCR Notes
    syllabus_results = syllabus_collection.query(
        query_texts=[question], n_results=5, include=['documents', 'distances']
    )
    ocr_results = ocr_collection.query(
        query_texts=[question], n_results=5, include=['documents', 'distances']
    )
    
    combined_chunks = []
    
    syl_docs = syllabus_results['documents'][0] if syllabus_results['documents'] else []
    syl_dists = syllabus_results['distances'][0] if syllabus_results['distances'] else []
    for doc, dist in zip(syl_docs, syl_dists):
        combined_chunks.append({'doc': doc, 'dist': dist, 'source': 'syllabus'})
        
    ocr_docs = ocr_results['documents'][0] if ocr_results['documents'] else []
    ocr_dists = ocr_results['distances'][0] if ocr_results['distances'] else []
    for doc, dist in zip(ocr_docs, ocr_dists):
        combined_chunks.append({'doc': doc, 'dist': dist, 'source': 'ocr_notes'})
        
    ocr_chunk_count = len(ocr_docs)
    if ocr_chunk_count == 0:
        logger.warning(f"No OCR chunks retrieved for question: '{question}'")
    
    # Sort hybrid by distance
    combined_chunks.sort(key=lambda x: x['dist'])
    top_chunks = combined_chunks[:5]
    
    top_docs = [c['doc'] for c in top_chunks]
    
    if top_chunks:
        avg_dist = sum(c['dist'] for c in top_chunks) / len(top_chunks)
        avg_similarity = max(0.0, 1.0 - (avg_dist / 2.0))
    else:
        avg_similarity = 0.0
    
    # 3. Fetch matching teacher tags
    tags = db.query(TeacherTag).all()
    matching_tags = []
    exam_note = None
    used_teacher_tag = False
    not_in_exam = False
    relevance_val = None
    question_lower = question.lower()
    
    for tag in tags:
        topic_words = [w for w in tag.topic.lower().split() if len(w) > 3]
        if any(word in question_lower for word in topic_words):
            matching_tags.append(tag)
            used_teacher_tag = True
            relevance_val = tag.exam_relevance
            if tag.exam_relevance == False:
                not_in_exam = True
                exam_note = "This topic was marked as not coming in exam by instructor."
            elif tag.exam_relevance == True:
                exam_note = "Marked important by instructor."
                
    if used_teacher_tag:
        avg_similarity = max(avg_similarity + 0.3, 0.4)
        
    avg_similarity = min(0.99, avg_similarity)
    
    logger.info(f"Retrieval Data | Similarity: {avg_similarity:.2f} | Tag Match: {used_teacher_tag} | Exam Relevance: {relevance_val} | OCR Chunks: {ocr_chunk_count}")
    
    # 4. Fetch recent community discussion (Chat Messages)
    from models import ChatMessage
    recent_chats = db.query(ChatMessage).order_by(ChatMessage.timestamp.desc()).limit(10).all()
    community_context = "\n".join([f"{msg.role.capitalize()}: {msg.message}" for msg in reversed(recent_chats)])
    
    # Confidence Logic & Strict Refusal
    if avg_similarity < 0.3 and not used_teacher_tag:
        logger.info(f"Strict refusal triggered for '{question}' ({avg_similarity:.2f})")
        return AskResponse(
            refusal=True,
            message="Insufficient syllabus-backed evidence.",
            confidence_level="LOW",
            confidence_score=round(avg_similarity, 2),
            confidence_reason="Low syllabus overlap and no teacher confirmation."
        )

    if avg_similarity >= 0.75:
        confidence_level = "HIGH"
        confidence_reason = "High syllabus overlap and strong retrieval match." if not used_teacher_tag else "Confirmed by teacher tag and high retrieval overlap."
    elif avg_similarity >= 0.5:
        confidence_level = "MEDIUM"
        confidence_reason = "Based on partial syllabus overlap and no direct teacher tag match." if not used_teacher_tag else "Backed by teacher memory but partial text overlap."
    else:
        confidence_level = "LOW"
        confidence_reason = "Low syllabus overlap but attempting to answer based on teacher reference." if used_teacher_tag else "Low syllabus overlap, confidence is weak."
        
    # Valid answer flow, but Not in Exam
    if not_in_exam:
        logger.info(f"Answering but injecting Not-in-Exam warning.")
        
    # Build Context
    context = "Knowledge Chunks:\n" + "\n".join(top_docs)
    if matching_tags:
        context += "\n\nTeacher Tags (Structured Metadata):\n"
        for t in matching_tags:
            context += f"{{ 'topic': '{t.topic}', 'exam_relevance': {t.exam_relevance}, 'importance': '{t.importance}' }}\n"
            
    if community_context:
        context += "\n\nRecent Community Discussion:\n" + community_context

    system_prompt = (
        "You are a helpful and intelligent classroom assistant. "
        "First, answer the user's question clearly and accurately to the best of your ability using the provided Knowledge Chunks. "
        "If the Teacher Tags state 'exam_relevance' == False, you MUST explicitly state exactly: "
        "'This topic was marked as NOT coming in exam by the instructor.' "
        "Teacher tags are authoritative and must not be reinterpreted or contradicted. "
        "If the Recent Community Discussion contains relevant context, mention it. "
        "If the topic is off-topic to computer science or academics entirely, then you may refuse, but otherwise always try to help."
    )
    
    prompt = f"""System: {system_prompt}
    
Context:
{context}

Question: {question}

Explanation Mode Constraint: Please explain in a '{mode}' format. (e.g. quick = 1-2 sentences, step = structured steps, example = give examples).
"""
    try:
        if not model:
             return AskResponse(
                refusal=True,
                message="AI service temporarily unavailable.",
                confidence_score=0.0,
                confidence_level="LOW",
                confidence_reason="Service down",
                exam_note=None,
                used_teacher_tag=False
            )
            
        response = model.generate_content(prompt)
        logger.info(f"Gemini raw response: {str(response)}")
        
        # Safely extract text
        if hasattr(response, 'text') and response.text:
            answer = response.text
        elif hasattr(response, 'candidates') and response.candidates and response.candidates[0].content.parts:
            answer = response.candidates[0].content.parts[0].text
        else:
            answer = ""
            
        # Failsafe if empty
        if not answer or not answer.strip():
             return AskResponse(
                refusal=True,
                message="AI generated an empty response.",
                confidence_score=0.0,
                confidence_level="LOW",
                confidence_reason="Empty generation",
                exam_note=None,
                used_teacher_tag=False
            )
            
    except Exception as e:
        logger.error(f"Gemini API Error: {str(e)}")
        return AskResponse(
            refusal=True,
            message="AI service temporarily unavailable.",
            confidence_score=0.0,
            confidence_level="LOW",
            confidence_reason="API Exception",
            exam_note=None,
            used_teacher_tag=False
        )
        
    logger.info(f"Answered '{question}' with confidence {confidence_level} ({avg_similarity:.2f})")
    
    # Save to history if user is present
    if user_id:
        new_history = StudentQuestion(
            user_id=user_id,
            question=question,
            answer=answer,
            confidence_level=confidence_level
        )
        db.add(new_history)
        db.commit()
    
    return AskResponse(
        answer=answer,
        confidence_score=round(avg_similarity, 2),
        confidence_level=confidence_level,
        confidence_reason=confidence_reason,
        exam_note=exam_note,
        used_teacher_tag=used_teacher_tag,
        refusal=False
    )

@router.get("/my_history", response_model=list[StudentQuestionResponse])
def get_my_history(user_id: str, db: Session = Depends(get_db)):
    if not user_id:
        raise HTTPException(status_code=400, detail="User ID required query block")
    history = db.query(StudentQuestion).filter(StudentQuestion.user_id == user_id).order_by(StudentQuestion.timestamp.desc()).all()
    return history
