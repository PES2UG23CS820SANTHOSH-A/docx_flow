import os
import json
import base64
import re
import google.generativeai as genai
from pathlib import Path

genai.configure(api_key=os.getenv("GEMINI_API_KEY", ""))

EXTRACTION_PROMPT = """
You are an expert OCR system for manufacturing operational documents.
Analyze this document image and extract ALL visible operational data.

Extract the following fields (use null if not found or unclear):
- date: (date of operation, ISO format YYYY-MM-DD if possible)
- shift: (work shift - Morning/Afternoon/Night/A/B/C or similar)
- employee_number: (employee/worker ID or number)
- operation_code: (operation or process code)
- machine_number: (machine ID or number)
- work_order_number: (work order or job order number)
- quantity_produced: (numeric quantity produced, as a number)
- time_taken: (time taken in hours, as a number)
- notes: (any additional notes or observations)

Also provide a confidence score (0.0 to 1.0) for each field based on legibility:
- 1.0 = clearly readable, certain
- 0.7-0.9 = mostly clear with minor uncertainty
- 0.4-0.6 = partially legible, guessed
- 0.0-0.3 = very unclear or missing

Return ONLY a valid JSON object with this exact structure:
{
  "fields": {
    "date": "...",
    "shift": "...",
    "employee_number": "...",
    "operation_code": "...",
    "machine_number": "...",
    "work_order_number": "...",
    "quantity_produced": null,
    "time_taken": null,
    "notes": "..."
  },
  "confidence": {
    "date": 0.9,
    "shift": 0.8,
    "employee_number": 0.7,
    "operation_code": 0.6,
    "machine_number": 0.9,
    "work_order_number": 0.5,
    "quantity_produced": 0.8,
    "time_taken": 0.7,
    "notes": 0.9
  }
}

Do not include any explanation or markdown, only the JSON.
"""


def extract_from_image(file_path: str) -> dict:
    """Use Gemini Vision to extract data from document image."""
    model = genai.GenerativeModel("gemini-1.5-flash")

    with open(file_path, "rb") as f:
        image_data = f.read()

    ext = Path(file_path).suffix.lower()
    mime_map = {
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
        ".pdf": "application/pdf",
    }
    mime_type = mime_map.get(ext, "image/jpeg")

    image_part = {
        "mime_type": mime_type,
        "data": base64.b64encode(image_data).decode("utf-8"),
    }

    response = model.generate_content([EXTRACTION_PROMPT, image_part])
    text = response.text.strip()

    # Strip markdown code fences if present
    text = re.sub(r"```json|```", "", text).strip()

    result = json.loads(text)
    return result


def validate_record(fields: dict) -> list:
    """Apply business validation rules and return list of error dicts."""
    errors = []

    # Mandatory fields
    mandatory = ["date", "shift", "employee_number", "work_order_number", "quantity_produced"]
    for field in mandatory:
        if not fields.get(field):
            errors.append({"field": field, "rule": "mandatory", "message": f"{field.replace('_', ' ').title()} is required"})

    # Shift validation
    valid_shifts = ["morning", "afternoon", "night", "a", "b", "c", "day", "evening"]
    shift = (fields.get("shift") or "").lower().strip()
    if shift and shift not in valid_shifts:
        errors.append({"field": "shift", "rule": "invalid_value", "message": f"Shift '{fields['shift']}' is not a recognized value (Morning/Afternoon/Night/A/B/C)"})

    # Quantity validation
    qty = fields.get("quantity_produced")
    if qty is not None:
        try:
            qty_num = float(qty)
            if qty_num <= 0:
                errors.append({"field": "quantity_produced", "rule": "non_positive", "message": "Quantity produced must be a positive number"})
            if qty_num > 100000:
                errors.append({"field": "quantity_produced", "rule": "suspicious_value", "message": f"Quantity {qty_num} seems unusually large"})
        except (ValueError, TypeError):
            errors.append({"field": "quantity_produced", "rule": "invalid_type", "message": "Quantity produced must be a number"})

    # Time taken validation
    time_val = fields.get("time_taken")
    if time_val is not None:
        try:
            t = float(time_val)
            if t <= 0:
                errors.append({"field": "time_taken", "rule": "non_positive", "message": "Time taken must be positive"})
            if t > 24:
                errors.append({"field": "time_taken", "rule": "suspicious_value", "message": f"Time taken ({t} hours) exceeds 24 hours"})
        except (ValueError, TypeError):
            errors.append({"field": "time_taken", "rule": "invalid_type", "message": "Time taken must be a number"})

    # Machine number format (basic check - alphanumeric)
    machine = fields.get("machine_number") or ""
    if machine and not re.match(r"^[A-Za-z0-9\-_/]+$", machine.strip()):
        errors.append({"field": "machine_number", "rule": "invalid_format", "message": "Machine number should be alphanumeric"})

    return errors
