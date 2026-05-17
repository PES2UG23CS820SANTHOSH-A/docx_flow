from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.database import engine, Base
from app.api import documents, records, dashboard

Base.metadata.create_all(bind=engine)

app = FastAPI(title="DocFlow - Manufacturing OCR System", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(documents.router, prefix="/api/documents", tags=["documents"])
app.include_router(records.router, prefix="/api/records", tags=["records"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["dashboard"])

@app.get("/")
def root():
    return {"status": "DocFlow API running", "version": "1.0.0"}

@app.get("/health")
def health():
    return {"status": "ok"}
