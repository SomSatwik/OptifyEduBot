import os
os.environ["ANONYMIZED_TELEMETRY"] = "False"
import chromadb
from fastapi import APIRouter, File, UploadFile, HTTPException, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import KnowledgeDocument
import logging_config

router = APIRouter(prefix="/syllabus", tags=["Syllabus"])
logger = logging_config.get_logger("embeddings")

# Init ChromaDB
os.makedirs("data", exist_ok=True)
chroma_client = chromadb.PersistentClient(path="./data/chroma")
syllabus_collection = chroma_client.get_or_create_collection(name="syllabus")

def chunk_text(text: str, num_words: int = 500) -> list[str]:
    words = text.split()
    chunks = []
    for i in range(0, len(words), num_words):
        chunks.append(" ".join(words[i:i + num_words]))
    return chunks

@router.post("/upload_syllabus")
async def upload_syllabus(file: UploadFile = File(...), db: Session = Depends(get_db)):
    import io
    from pypdf import PdfReader
    
    file_bytes = await file.read()
    
    # Save file immediately
    os.makedirs("data/uploads", exist_ok=True)
    file_path = f"data/uploads/{file.filename}"
    with open(file_path, "wb") as f:
        f.write(file_bytes)
    file_url = f"/uploads/{file.filename}"

    if file.filename.lower().endswith(".pdf"):
        try:
            reader = PdfReader(io.BytesIO(file_bytes))
            text_content = ""
            for page in reader.pages:
                text_content += page.extract_text() + "\n"
        except Exception as e:
            logger.error(f"PDF Parsing Failed: {str(e)}")
            raise HTTPException(status_code=400, detail="Could not read PDF file.")
    else:
        text_content = file_bytes.decode("utf-8", errors="ignore")
        
    if not text_content.strip():
        raise HTTPException(status_code=400, detail="Empty file")

    chunks = chunk_text(text_content, 500)
    
    ids = []
    documents = []
    metadatas = []
    
    for idx, chunk in enumerate(chunks):
        chunk_id = f"{file.filename}_{idx}"
        ids.append(chunk_id)
        documents.append(chunk)
        metadatas.append({"source": file.filename, "chunk_index": idx})
        
    syllabus_collection.add(
        documents=documents,
        metadatas=metadatas,
        ids=ids
    )
    
    new_doc = KnowledgeDocument(
        filename=file.filename,
        doc_type="syllabus",
        preview_text=text_content[:200],
        file_url=file_url
    )
    db.add(new_doc)
    db.commit()
    
    logger.info(f"Syllabus uploaded and indexed: {file.filename}, {len(chunks)} chunks")
    
    return {"status": "indexed", "filename": file.filename, "chunks": len(chunks)}

def query_syllabus(query: str, n_results: int = 3):
    results = syllabus_collection.query(
        query_texts=[query],
        n_results=n_results
    )
    if results and results["documents"] and results["documents"][0]:
        return results["documents"][0]
    return []
