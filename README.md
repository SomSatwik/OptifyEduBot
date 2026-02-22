# SyllabusGuard - Collective Classroom Intelligence

A full-stack, mobile-first application designed to intelligently capture classroom context, track teacher-marked important topics, and provide syllabus-backed AI assistance to students.

## Features

- **Classroom Memory Engine**: Automatically tags and remembers topics marked as "important" or "not in exam" by the teacher during live community chat.
- **Syllabus-Backed AI**: AI explicitly checks the syllabus, uploaded OCR notes, and teacher history before answering. Strict boundaries prevent hallucination on off-topic questions.
- **Knowledge Library**: Teachers can upload Syllabus drafts (`.txt`, `.pdf`) and physical handwritten Notes (via OCR).
- **Role-Based Access Control**: Distinct Teacher and Student workspaces and permissions.
- **Cross-Device Ready**: Start the server locally and instantly access the platform from your mobile device via your local IP address.
- **Modern Premium Interface**: Dark-mode iOS-style bottom navigation and Framer Motion micro-animations.

## Technology Stack

### Backend
- **FastAPI**: High-performance asynchronous API framework.
- **ChromaDB**: Local vector database for semantic search across syllabus chunks and OCR notes.
- **Google Gemini API**: `gemma-3-1b-it` model powers semantic reasoning and intelligent generation.
- **SQLite**: Relational database for persistent chat logs, teacher tags, and student question history.
- **Tesseract OCR / PyPDF**: Text extraction from physical notes and PDF syllabus documents.

### Frontend
- **Next.js (App Router)**: React framework optimized for speed and API integration.
- **Tailwind CSS & Shadcn UI**: Utility-first styling with premium, accessible component primitives.
- **Framer Motion**: Smooth, dynamic UI animations (confidence bars, transitions).

## Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v18 or higher)
- **Python** (3.9 or higher)
- Tesseract OCR engine installed on your system.

## Setup & Installation

### 1. Database & Backend Setup

Navigate to the backend directory and install the Python dependencies:

```bash
cd backend
pip install -r requirements.txt
pip install pypdf pytesseract chromadb google-generativeai sqlalchemy fastapi uvicorn python-multipart pillow python-dotenv
```

Configure your environment variables. Create a `.env` file in the `backend` directory:

```env
GEMINI_API_KEY=your_google_api_key_here
```

Start the FastAPI Backend Server:

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
*(The `--host 0.0.0.0` flag is crucial as it exposes the API to your local Wi-Fi network for mobile access).*

### 2. Frontend Setup

Open a **new terminal window**, navigate to the frontend directory, and install the Node dependencies:

```bash
cd frontend
npm install
```

Start the Next.js Development Server:

```bash
npm run dev
```

## Accessing on Your Mobile Device

Because the backend is bound to `0.0.0.0` and Next.js broadcasts locally, you can use the app on your phone natively without deploying to the cloud.

1. Ensure your phone and your computer are connected to the **same Wi-Fi network**.
2. Find your computer's local IPv4 Address (e.g., `192.168.x.x` or `10.x.x.x`). You can find this by running `ipconfig` (Windows) or `ifconfig` (Mac/Linux) in your terminal.
3. Open a browser on your phone and navigate to:
   **`http://YOUR_LOCAL_IP:3000`** 
   *(Example: `http://192.168.1.5:3000`)*

The frontend will automatically proxy backend requests internally!

---

## Architectural Workflow (Mermaid)

You can copy the code block below into [Mermaid Live Editor](https://mermaid.live/) to visualize the system diagram.

```mermaid
graph TD
    %% Define Roles
    Teacher[Teacher]
    Student[Student]

    %% Frontend App
    subgraph Frontend [Next.js Web Application]
        Auth[Login / Role Select]
        ChatUI[Community Chat]
        AskUI[Ask AI Screen]
        UploadUI[Upload Syllabus / Notes]
        Library[Knowledge Library]
    end

    %% Backend API
    subgraph Backend [FastAPI Server]
        AuthAPI[Auth & Sessions]
        Sockets[Chat Endpoints]
        TagEngine[Memory Engine / Auto-Tagger]
        AIService[AI Ask Endpoint]
        UploadManager[Upload Handlers]
        
        %% Extraction Layers
        PyPDF[PyPDF Text Extractor]
        Tesseract[Tesseract OCR]
    end

    %% Databases
    subgraph Databases [Persistence Layer]
        SQLite[(SQLite DB)]
        Chroma[(ChromaDB Vector Store)]
        Disk[(Local File Storage)]
    end

    %% External Services
    Gemini([Google Gemini API])

    %% User Interactions
    Teacher -->|Logs In| Auth
    Student -->|Logs In| Auth
    Auth --> AuthAPI

    Teacher -->|Sends Message| ChatUI
    Student -->|Sends Message| ChatUI
    ChatUI --> Sockets
    
    %% Tagging Flow
    Sockets --> TagEngine
    TagEngine -->|Identifies 'Important' / 'Not in Exam'| SQLite

    %% Upload Flow
    Teacher -->|Uploads PDF / Text| UploadUI
    Teacher -->|Uploads Image| UploadUI
    UploadUI --> UploadManager
    UploadManager -->|Text| PyPDF
    UploadManager -->|Images| Tesseract
    
    PyPDF -->|Saves Raw File| Disk
    Tesseract -->|Saves Image| Disk
    PyPDF -->|Chunks Text| Chroma
    Tesseract -->|Chunks Text| Chroma
    UploadManager -->|Logs Metadata| SQLite
    
    %% AI Flow
    Student -->|Asks Question| AskUI
    AskUI --> AIService
    AIService -->|Queries Context| Chroma
    AIService -->|Queries Rules| SQLite
    
    AIService -->|Prompts with Context| Gemini
    Gemini -->|Returns Answer| AIService
    AIService -->|Responds + Confidence| AskUI
    
    %% UI Display
    Library -->|Fetches Metadata| SQLite
    Library -->|Serves Files| Disk
```
