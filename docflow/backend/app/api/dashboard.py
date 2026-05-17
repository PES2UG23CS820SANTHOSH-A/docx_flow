from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, case
from app.db.database import get_db
from app.models.models import Document, ExtractedRecord, DocumentStatus

router = APIRouter()


@router.get("/")
def get_dashboard(db: Session = Depends(get_db)):
    # Document counts
    total_docs = db.query(func.count(Document.id)).scalar()
    processed_docs = db.query(func.count(Document.id)).filter(Document.status == DocumentStatus.EXTRACTED).scalar()
    failed_docs = db.query(func.count(Document.id)).filter(Document.status == DocumentStatus.FAILED).scalar()
    processing_docs = db.query(func.count(Document.id)).filter(Document.status == DocumentStatus.PROCESSING).scalar()

    # Record counts
    total_records = db.query(func.count(ExtractedRecord.id)).scalar()
    records_with_errors = db.query(func.count(ExtractedRecord.id)).filter(ExtractedRecord.has_errors == True).scalar()
    reviewed_records = db.query(func.count(ExtractedRecord.id)).filter(ExtractedRecord.is_reviewed == True).scalar()

    # Total quantity produced
    total_qty = db.query(func.sum(ExtractedRecord.quantity_produced)).scalar() or 0

    # Shift-wise summary
    shift_summary = db.query(
        ExtractedRecord.shift,
        func.count(ExtractedRecord.id).label("count"),
        func.sum(ExtractedRecord.quantity_produced).label("total_qty"),
        func.avg(ExtractedRecord.quantity_produced).label("avg_qty"),
    ).filter(
        ExtractedRecord.shift.isnot(None)
    ).group_by(ExtractedRecord.shift).all()

    # Machine-wise summary
    machine_summary = db.query(
        ExtractedRecord.machine_number,
        func.count(ExtractedRecord.id).label("count"),
        func.sum(ExtractedRecord.quantity_produced).label("total_qty"),
    ).filter(
        ExtractedRecord.machine_number.isnot(None)
    ).group_by(ExtractedRecord.machine_number).order_by(func.count(ExtractedRecord.id).desc()).limit(10).all()

    # Recent uploads (last 10)
    recent = db.query(Document).order_by(Document.uploaded_at.desc()).limit(10).all()

    return {
        "summary": {
            "total_documents": total_docs,
            "processed_documents": processed_docs,
            "failed_documents": failed_docs,
            "processing_documents": processing_docs,
            "total_records": total_records,
            "records_with_errors": records_with_errors,
            "reviewed_records": reviewed_records,
            "total_quantity_produced": round(float(total_qty), 2),
            "validation_pass_rate": round((total_records - records_with_errors) / max(total_records, 1) * 100, 1),
        },
        "shift_summary": [
            {
                "shift": s.shift,
                "count": s.count,
                "total_qty": round(float(s.total_qty or 0), 2),
                "avg_qty": round(float(s.avg_qty or 0), 2),
            }
            for s in shift_summary
        ],
        "machine_summary": [
            {
                "machine_number": m.machine_number,
                "count": m.count,
                "total_qty": round(float(m.total_qty or 0), 2),
            }
            for m in machine_summary
        ],
        "recent_uploads": [
            {
                "id": d.id,
                "filename": d.original_filename,
                "status": d.status,
                "uploaded_at": d.uploaded_at,
            }
            for d in recent
        ],
    }
