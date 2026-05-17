from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel
from typing import Optional
from app.db.database import get_db
from app.models.models import ExtractedRecord, Document
from app.services.gemini_service import validate_record

router = APIRouter()


class RecordUpdate(BaseModel):
    date: Optional[str] = None
    shift: Optional[str] = None
    employee_number: Optional[str] = None
    operation_code: Optional[str] = None
    machine_number: Optional[str] = None
    work_order_number: Optional[str] = None
    quantity_produced: Optional[float] = None
    time_taken: Optional[float] = None
    notes: Optional[str] = None
    is_reviewed: Optional[bool] = None


@router.get("/")
def list_records(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    shift: Optional[str] = None,
    has_errors: Optional[bool] = None,
    is_reviewed: Optional[bool] = None,
    db: Session = Depends(get_db),
):
    q = db.query(ExtractedRecord)

    if search:
        q = q.filter(
            or_(
                ExtractedRecord.employee_number.ilike(f"%{search}%"),
                ExtractedRecord.work_order_number.ilike(f"%{search}%"),
                ExtractedRecord.machine_number.ilike(f"%{search}%"),
                ExtractedRecord.operation_code.ilike(f"%{search}%"),
            )
        )
    if shift:
        q = q.filter(ExtractedRecord.shift.ilike(f"%{shift}%"))
    if has_errors is not None:
        q = q.filter(ExtractedRecord.has_errors == has_errors)
    if is_reviewed is not None:
        q = q.filter(ExtractedRecord.is_reviewed == is_reviewed)

    records = q.order_by(ExtractedRecord.created_at.desc()).offset(skip).limit(limit).all()

    return [
        {
            "id": r.id,
            "document_id": r.document_id,
            "date": r.date,
            "shift": r.shift,
            "employee_number": r.employee_number,
            "operation_code": r.operation_code,
            "machine_number": r.machine_number,
            "work_order_number": r.work_order_number,
            "quantity_produced": r.quantity_produced,
            "time_taken": r.time_taken,
            "notes": r.notes,
            "confidence_scores": r.confidence_scores,
            "validation_errors": r.validation_errors,
            "has_errors": r.has_errors,
            "is_reviewed": r.is_reviewed,
            "reviewed_at": r.reviewed_at,
            "created_at": r.created_at,
        }
        for r in records
    ]


@router.get("/{record_id}")
def get_record(record_id: int, db: Session = Depends(get_db)):
    r = db.query(ExtractedRecord).filter(ExtractedRecord.id == record_id).first()
    if not r:
        raise HTTPException(404, "Record not found")
    return r


@router.patch("/{record_id}")
def update_record(record_id: int, update: RecordUpdate, db: Session = Depends(get_db)):
    r = db.query(ExtractedRecord).filter(ExtractedRecord.id == record_id).first()
    if not r:
        raise HTTPException(404, "Record not found")

    update_data = update.dict(exclude_unset=True)
    for key, val in update_data.items():
        setattr(r, key, val)

    # Re-validate after update
    fields = {
        "date": r.date, "shift": r.shift, "employee_number": r.employee_number,
        "operation_code": r.operation_code, "machine_number": r.machine_number,
        "work_order_number": r.work_order_number, "quantity_produced": r.quantity_produced,
        "time_taken": r.time_taken,
    }
    errors = validate_record(fields)
    r.validation_errors = errors
    r.has_errors = len(errors) > 0

    if update.is_reviewed:
        r.reviewed_at = datetime.utcnow()

    db.commit()
    db.refresh(r)
    return {"message": "Updated", "has_errors": r.has_errors, "validation_errors": r.validation_errors}
