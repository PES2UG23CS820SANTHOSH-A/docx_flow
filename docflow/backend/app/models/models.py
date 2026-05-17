from sqlalchemy import Column, Integer, String, Float, DateTime, JSON, Text, Boolean, Enum
from sqlalchemy.sql import func
import enum
from app.db.database import Base


class DocumentStatus(str, enum.Enum):
    UPLOADED = "uploaded"
    PROCESSING = "processing"
    EXTRACTED = "extracted"
    REVIEWED = "reviewed"
    FAILED = "failed"


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, nullable=False)
    original_filename = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    file_type = Column(String)  # pdf or image
    status = Column(String, default=DocumentStatus.UPLOADED)
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())
    processed_at = Column(DateTime(timezone=True), nullable=True)
    extraction_raw = Column(JSON, nullable=True)  # raw gemini response
    error_message = Column(Text, nullable=True)


class ExtractedRecord(Base):
    __tablename__ = "extracted_records"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, nullable=False, index=True)

    # Extracted fields
    date = Column(String, nullable=True)
    shift = Column(String, nullable=True)
    employee_number = Column(String, nullable=True)
    operation_code = Column(String, nullable=True)
    machine_number = Column(String, nullable=True)
    work_order_number = Column(String, nullable=True)
    quantity_produced = Column(Float, nullable=True)
    time_taken = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)

    # Confidence scores per field (0.0 - 1.0)
    confidence_scores = Column(JSON, nullable=True)

    # Validation
    validation_errors = Column(JSON, nullable=True)
    has_errors = Column(Boolean, default=False)
    is_reviewed = Column(Boolean, default=False)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
