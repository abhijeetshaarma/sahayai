from fastapi import FastAPI

from app.api.routes import router

app = FastAPI(
    title="SahayAI AI Service",
    version="0.1.0",
    description="Multilingual PDF ingestion, hybrid pgvector+tsvector retrieval, LLM orchestration, and RAG evaluation",
)

app.include_router(router)
