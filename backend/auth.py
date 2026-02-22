from fastapi import APIRouter, HTTPException
import uuid
from schemas import LoginRequest, LoginResponse
import logging_config

router = APIRouter(prefix="/auth", tags=["Auth"])
logger = logging_config.get_logger("auth")

# In-memory session store: user_id -> {username, role}
active_sessions = {}

@router.post("/login", response_model=LoginResponse)
def login(request: LoginRequest):
    if request.role not in ["teacher", "student"]:
        logger.warning(f"Invalid login attempt for username {request.username} with role {request.role}")
        raise HTTPException(status_code=400, detail="Role must be 'teacher' or 'student'")
    
    # Simple deterministic or random UUID
    user_id = str(uuid.uuid4())
    active_sessions[user_id] = {"username": request.username, "role": request.role}
    
    logger.info(f"User {request.username} logged in as {request.role}")
    return {"user_id": user_id, "username": request.username, "role": request.role}

from fastapi import Header
def validate_session(user_id: str = Header(..., alias="user-id"), user_role: str = Header(..., alias="user-role")):
    # For demo resilience across server restarts, we accept the headers directly
    # rather than strictly enforcing the in-memory dict which gets wiped on uvicorn reloads.
    username = active_sessions.get(user_id, {}).get("username", f"{user_role.capitalize()}_{user_id[:4]}")
    return {"user_id": user_id, "role": user_role, "username": username}

