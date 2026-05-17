# DocFlow — Manufacturing OCR System

AI-powered workflow automation for digitizing handwritten manufacturing documents. Built with FastAPI + React + PostgreSQL + Gemini Vision.

## Live Demo
Deploy link: _(your Render URL here after deployment)_

## Features

- **Document Upload** — drag & drop images (JPG/PNG/WebP) or PDFs
- **AI Extraction** — Gemini 1.5 Flash extracts 9 structured fields from handwritten docs
- **Confidence Scoring** — per-field confidence indicators (0–100%)
- **Validation** — 7 business rules (mandatory fields, shift values, machine formats, suspicious quantities, duplicate work orders)
- **Review Workflow** — inline editing, mark as reviewed
- **Dashboard** — shift-wise charts, machine output, validation pass rates
- **History** — search, filter, delete past documents with real-time status polling

## Tech Stack

| Layer | Tech |
|---|---|
| Backend | FastAPI (Python) |
| AI/OCR | Google Gemini 1.5 Flash Vision |
| Database | PostgreSQL (Render managed) |
| Frontend | React 18 + Recharts |
| Deploy | Render (backend + frontend + DB) |

## Local Setup

### Prerequisites
- Python 3.11+
- Node 18+
- PostgreSQL
- Gemini API key (free at [aistudio.google.com](https://aistudio.google.com))

### Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your DATABASE_URL and GEMINI_API_KEY
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
# Create .env.local
echo "REACT_APP_API_URL=http://localhost:8000" > .env.local
npm install
npm start
```

## Deploy to Render (One-click)

1. Fork this repo to your GitHub
2. Go to [render.com](https://render.com) → New → Blueprint
3. Connect your repo — Render will detect `render.yaml`
4. Set the `GEMINI_API_KEY` environment variable in the backend service
5. Deploy!

The `render.yaml` provisions:
- PostgreSQL database (free tier)
- FastAPI backend web service
- React static site

> **Note:** On Render free tier, uploaded files stored in `/tmp` are ephemeral. For production, integrate Cloudinary or S3 for file storage.

## Architecture

```
[User Browser]
     │
     ▼
[React SPA - Render Static]
     │ REST API calls
     ▼
[FastAPI Backend - Render Web Service]
     │                    │
     ▼                    ▼
[PostgreSQL DB]    [Gemini Vision API]
[Render Managed]   [Google Cloud]
```

## Extraction Schema

| Field | Type | Validation |
|---|---|---|
| date | string | ISO date format |
| shift | string | Morning/Afternoon/Night/A/B/C |
| employee_number | string | Required |
| operation_code | string | Optional |
| machine_number | string | Alphanumeric format |
| work_order_number | string | Required, duplicate check |
| quantity_produced | float | Required, > 0, < 100,000 |
| time_taken | float | Optional, 0–24 hours |
| notes | string | Optional |

## Validation Rules

1. **Mandatory fields** — date, shift, employee_number, work_order_number, quantity_produced
2. **Shift values** — must be Morning/Afternoon/Night/A/B/C/Day/Evening
3. **Quantity range** — must be positive, flags if > 100,000
4. **Time range** — must be 0–24 hours
5. **Machine format** — alphanumeric only
6. **Duplicate work orders** — cross-document duplicate detection
7. **Type validation** — quantity and time must be numeric

## Assumptions & Tradeoffs

- **File storage:** Files stored on disk (`/tmp` on Render). For production, use S3/Cloudinary.
- **Background processing:** Uses FastAPI BackgroundTasks (single process). For production scale, use Celery + Redis.
- **Auth:** No authentication — add JWT/OAuth for production.
- **Gemini model:** Using `gemini-1.5-flash` for speed/cost balance. `gemini-1.5-pro` gives better accuracy on difficult handwriting.
- **PDF handling:** PDFs sent directly to Gemini which handles first-page rendering internally.
