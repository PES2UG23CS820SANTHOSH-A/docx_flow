import os
import shutil
import uuid
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.models.models import Document, ExtractedRecord, DocumentStatus
from app.services.gemini_service import extract_from_image, validate_record

router = APIRouter()

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "/tmp/docflow_uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

ALLOWED_TYPES = {
    "image/jpeg", "image/jpg", "image/png", "image/webp",
    "application/pdf"
}


def process_document(doc_id: int, file_path: str, db: Session):
    """Background task: run Gemini extraction + validation."""
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        return

    try:
        doc.status = DocumentStatus.PROCESSING
        db.commit()

        result = extract_from_image(file_path)
        fields = result.get("fields", {})
        confidence = result.get("confidence", {})

        # Convert quantity and time to float
        for num_field in ["quantity_produced", "time_taken"]:
            val = fields.get(num_field)
            if val is not None:
                try:
                    fields[num_field] = float(val)
                except (ValueError, TypeError):
                    fields[num_field] = None

        errors = validate_record(fields)

        # Check for duplicate work order
        if fields.get("work_order_number"):
            existing = db.query(ExtractedRecord).filter(
                ExtractedRecord.work_order_number == fields["work_order_number"],
                ExtractedRecord.document_id != doc_id
            ).first()
            if existing:
                errors.append({
                    "field": "work_order_number",
                    "rule": "duplicate",
                    "message": f"Work order {fields['work_order_number']} already exists in document #{existing.document_id}"
                })

        record = ExtractedRecord(
            document_id=doc_id,
            date=fields.get("date"),
            shift=fields.get("shift"),
            employee_number=fields.get("employee_number"),
            operation_code=fields.get("operation_code"),
            machine_number=fields.get("machine_number"),
            work_order_number=fields.get("work_order_number"),
            quantity_produced=fields.get("quantity_produced"),
            time_taken=fields.get("time_taken"),
            notes=fields.get("notes"),
            confidence_scores=confidence,
            validation_errors=errors,
            has_errors=len(errors) > 0,
        )
        db.add(record)

        doc.status = DocumentStatus.EXTRACTED
        doc.processed_at = datetime.utcnow()
        doc.extraction_raw = result
        db.commit()

    except Exception as e:
        doc.status = DocumentStatus.FAILED
        doc.error_message = str(e)
        db.commit()


@router.post("/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(400, f"File type {file.content_type} not supported. Use JPEG, PNG, WebP, or PDF.")

    ext = os.path.splitext(file.filename)[1]
    unique_name = f"{uuid.uuid4()}{ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_name)

    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    doc = Document(
        filename=unique_name,
        original_filename=file.filename,
        file_path=file_path,
        file_type="pdf" if file.content_type == "application/pdf" else "image",
        status=DocumentStatus.UPLOADED,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    background_tasks.add_task(process_document, doc.id, file_path, db)

    return {"id": doc.id, "filename": file.filename, "status": doc.status, "message": "Document uploaded and queued for processing"}


@router.get("/")
def list_documents(skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    docs = db.query(Document).order_by(Document.uploaded_at.desc()).offset(skip).limit(limit).all()
    return [
        {
            "id": d.id,
            "filename": d.original_filename,
            "status": d.status,
            "file_type": d.file_type,
            "uploaded_at": d.uploaded_at,
            "processed_at": d.processed_at,
            "error_message": d.error_message,
        }
        for d in docs
    ]


@router.get("/{doc_id}")
def get_document(doc_id: int, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(404, "Document not found")

    record = db.query(ExtractedRecord).filter(ExtractedRecord.document_id == doc_id).first()

    return {
        "document": {
            "id": doc.id,
            "filename": doc.original_filename,
            "status": doc.status,
            "file_type": doc.file_type,
            "uploaded_at": doc.uploaded_at,
            "processed_at": doc.processed_at,
            "error_message": doc.error_message,
        },
        "record": {
            "id": record.id,
            "date": record.date,
            "shift": record.shift,
            "employee_number": record.employee_number,
            "operation_code": record.operation_code,
            "machine_number": record.machine_number,
            "work_order_number": record.work_order_number,
            "quantity_produced": record.quantity_produced,
            "time_taken": record.time_taken,
            "notes": record.notes,
            "confidence_scores": record.confidence_scores,
            "validation_errors": record.validation_errors,
            "has_errors": record.has_errors,
            "is_reviewed": record.is_reviewed,
        } if record else None,
    }


@router.delete("/{doc_id}")
def delete_document(doc_id: int, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(404, "Document not found")
    db.query(ExtractedRecord).filter(ExtractedRecord.document_id == doc_id).delete()
    db.delete(doc)
    db.commit()
    return {"message": "Deleted"}
