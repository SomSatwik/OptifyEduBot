import os
os.environ["ANONYMIZED_TELEMETRY"] = "False"
import pytesseract
from PIL import Image
from fastapi import APIRouter, File, UploadFile, HTTPException, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import KnowledgeDocument
import io
import chromadb
from embeddings import chunk_text
import logging_config

router = APIRouter(prefix="/ocr", tags=["OCR"])
logger = logging_config.get_logger("ocr")

chroma_client = chromadb.PersistentClient(path="./data/chroma")
ocr_collection = chroma_client.get_or_create_collection(name="ocr_notes")

# On Windows you might need to specify the tesseract path. For standard python docker, it's in PATH.
# We will assume it's in PATH as per Dockerfile, or local environment.

def get_average_confidence(data) -> float:
    # simple parsing of pytesseract.image_to_data dict
    confidences = [int(conf) for conf in data['conf'] if str(conf) != '-1']
    if not confidences:
        return 0.0
    return sum(confidences) / len(confidences)

@router.post("/upload_note")
async def upload_note(file: UploadFile = File(...), db: Session = Depends(get_db)):
    try:
        contents = await file.read()
        
        # Save file immediately
        os.makedirs("data/uploads", exist_ok=True)
        file_path = f"data/uploads/{file.filename}"
        with open(file_path, "wb") as f:
            f.write(contents)
        file_url = f"/uploads/{file.filename}"

        image = Image.open(io.BytesIO(contents))
        
        # Extract text
        text = pytesseract.image_to_string(image).strip()
        
        # Get confidence
        data = pytesseract.image_to_data(image, output_type=pytesseract.Output.DICT)
        avg_confidence = get_average_confidence(data)
        
        if not text:
            raise ValueError("No text extracted from image.")
            
        reliability = "high" if avg_confidence >= 60 else "low"
        
        chunks = chunk_text(text, 500)
        
        ids = []
        documents = []
        metadatas = []
        
        for idx, chunk in enumerate(chunks):
            chunk_id = f"ocr_{file.filename}_{idx}"
            ids.append(chunk_id)
            documents.append(chunk)
            metadatas.append({"source": file.filename, "chunk_index": idx, "reliability": reliability})
            
        ocr_collection.add(
            documents=documents,
            metadatas=metadatas,
            ids=ids
        )
        
        new_doc = KnowledgeDocument(
            filename=file.filename,
            doc_type="ocr",
            preview_text=text[:200],
            file_url=file_url
        )
        db.add(new_doc)
        db.commit()
        
        logger.info(f"OCR indexed: {file.filename}, Confidence: {avg_confidence:.2f}%, Reliability: {reliability}")
        
        return {
            "status": "indexed",
            "ocr_confidence": round(avg_confidence, 2),
            "reliability": reliability,
            "text_preview": text[:200]
        }
    except Exception as e:
        logger.error(f"OCR failed for {file.filename}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
