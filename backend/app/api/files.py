from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from pathlib import Path
from uuid import uuid4
import logging

from app.models.user_account import UserAccount, UserRole
from app.core.security import require_any_role

logger = logging.getLogger(__name__)
router = APIRouter()

UPLOAD_DIR = Path("uploads/tickets")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# Maximum file size: 10 MB
MAX_PDF_SIZE = 10 * 1024 * 1024

require_agent_or_travel = require_any_role(UserRole.TRAVEL_AGENT, UserRole.TRAVEL_DEPT)


@router.post("/files/ticket-pdf")
async def upload_ticket_pdf(
    file: UploadFile = File(...),
    current_user: UserAccount = Depends(require_agent_or_travel),
):
    """
    Upload a ticket PDF file.
    Returns the URL path to access the uploaded file.
    """
    # Validate file type
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    # Generate unique filename
    file_id = uuid4().hex
    filename = f"{file_id}.pdf"
    filepath = UPLOAD_DIR / filename

    try:
        # Read and validate file size
        content = await file.read()
        if len(content) > MAX_PDF_SIZE:
            raise HTTPException(status_code=400, detail="File too large. Maximum size is 10MB")

        # Write file
        with filepath.open("wb") as f:
            f.write(content)

        logger.info(f"Ticket PDF uploaded by {current_user.email}: {filename} ({len(content)} bytes)")

        # Return URL path for accessing the file
        url_path = f"/static/tickets/{filename}"
        return {"url": url_path}

    except Exception as e:
        logger.error(f"Failed to upload ticket PDF: {e}")
        raise HTTPException(status_code=500, detail="Failed to upload file")
