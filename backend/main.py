from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from database import engine, Base
from dotenv import load_dotenv
import os

load_dotenv()

import logging_config
import auth
import chat
import tags
import embeddings
import ocr
import ai_service
import analytics

from database import get_db, engine, Base
from sqlalchemy.orm import Session
from fastapi import Depends
from models import KnowledgeDocument
from schemas import KnowledgeDocumentResponse

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="SyllabusGuard API")

# Ensure uploads directory exists and mount it
os.makedirs("data/uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="data/uploads"), name="uploads")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(chat.router)
app.include_router(tags.router)
app.include_router(embeddings.router)
app.include_router(ocr.router)
app.include_router(ai_service.router)
app.include_router(analytics.router)

@app.get("/")
def health_check():
    return {"status": "ok", "app": "SyllabusGuard"}

@app.get("/library", response_model=list[KnowledgeDocumentResponse])
def get_library(db: Session = Depends(get_db)):
    return db.query(KnowledgeDocument).order_by(KnowledgeDocument.timestamp.desc()).all()

