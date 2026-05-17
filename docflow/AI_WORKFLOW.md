# AI_WORKFLOW.md — DocFlow Development

## AI Tools Used

- **Claude (Anthropic)** — primary development assistant throughout the project

## How AI Was Used

### Architecture & Planning
Claude helped design the overall system architecture:
- Decided on FastAPI + PostgreSQL + Gemini Vision stack
- Designed the extraction schema (9 fields with confidence scoring)
- Mapped out the validation rules from manufacturing domain knowledge

### Code Generation
Claude generated the majority of the codebase:
- FastAPI backend with SQLAlchemy models, Pydantic schemas, background task processing
- Gemini Vision integration with structured JSON prompting
- React frontend (all 4 pages: Dashboard, Upload, Records, History)
- Render deployment configuration (`render.yaml`)

### Prompting Strategy for Gemini Extraction
The extraction prompt was carefully engineered:
- Explicitly lists each field with type hints
- Asks for per-field confidence scores (0.0–1.0) with semantic anchors
- Instructs output as pure JSON (no markdown fences)
- Uses `re.sub` to strip accidental code fences from Gemini responses

### Debugging Workflows
- Claude helped debug SQLAlchemy relationship issues
- Identified `postgres://` → `postgresql://` URL fix required for Render
- Fixed React dropzone `accept` format (dict vs string in v14)

## Areas Where AI Helped Most
- **Boilerplate speed** — SQLAlchemy models, FastAPI routers, CORS setup
- **Prompt engineering** — structured output extraction from vision model
- **CSS design system** — consistent dark-theme design tokens
- **Render config** — `render.yaml` with proper database linking

## Areas Requiring Manual Intervention
- **Domain validation rules** — deciding what "valid" looks like for manufacturing data required human judgment
- **UI/UX decisions** — confidence bar placement, error highlighting style
- **Tradeoff decisions** — ephemeral storage vs. S3, BackgroundTasks vs. Celery
