import hmac
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, Header, HTTPException, UploadFile
from pydantic import BaseModel

from app.chat.orchestrator import process_chat_message
from app.core.config import get_settings
from app.core.db import get_connection
from app.core.languages import LANGUAGES
from app.eval.runner import run_evaluation
from app.ingestion.pipeline import ingest_pdf
from app.retrieval.hybrid import hybrid_search
from app.speech.provider import get_speech_provider

router = APIRouter()
MAX_AUDIO_BYTES = 15 * 1024 * 1024


def verify_internal_key(x_internal_api_key: str | None = Header(default=None)) -> None:
    expected = get_settings().internal_api_key
    provided = x_internal_api_key or ""
    if not expected or not hmac.compare_digest(provided.encode("utf-8"), expected.encode("utf-8")):
        raise HTTPException(status_code=401, detail="Invalid internal API key")


class IngestRequest(BaseModel):
    file_path: str
    scheme_id: str | None = None


class RetrieveRequest(BaseModel):
    query: str
    limit: int = 5


class ChatRequest(BaseModel):
    message: str
    preferred_lang: str = "en"
    profile: dict = {}
    history: list[dict] = []


class SpeechSynthesizeRequest(BaseModel):
    text: str
    lang: str = "en"


@router.get("/health")
def health() -> dict:
    settings = get_settings()
    db_status = "UP"
    chunks_indexed = 0
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT count(*) FROM document_chunks")
                row = cur.fetchone()
                chunks_indexed = int(row[0]) if row else 0
    except Exception:
        db_status = "DOWN"
    return {
        "status": "UP" if db_status == "UP" else "DEGRADED",
        "service": "ai-service",
        "database": db_status,
        "chunks_indexed": chunks_indexed,
        "embedding_model": settings.embedding_model,
        "llm_provider": settings.llm_provider,
        "speech_provider": settings.speech_provider,
    }


@router.get("/languages")
def list_languages() -> list[dict]:
    return LANGUAGES


@router.get("/speech/capabilities")
def speech_capabilities() -> dict:
    return get_speech_provider().capabilities()


@router.post("/speech/transcribe")
async def speech_transcribe(
    file: UploadFile = File(...),
    lang: str = Form("en"),
) -> dict:
    audio_bytes = await file.read()
    if len(audio_bytes) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="Audio file exceeds 15MB limit")
    return get_speech_provider().transcribe(audio_bytes, lang=lang)


@router.post("/speech/synthesize")
def speech_synthesize(req: SpeechSynthesizeRequest) -> dict:
    return get_speech_provider().synthesize(req.text, lang=req.lang)


@router.post("/ingest", dependencies=[Depends(verify_internal_key)])
def ingest_endpoint(req: IngestRequest, background_tasks: BackgroundTasks) -> dict:
    path = Path(req.file_path)
    if path.suffix.lower() != ".pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are supported for ingestion")
    if not path.exists():
        raise HTTPException(status_code=404, detail=f"File not found: {req.file_path}")
    background_tasks.add_task(ingest_pdf, str(path), req.scheme_id)
    return {"status": "QUEUED", "file_name": path.name, "scheme_id": req.scheme_id}


@router.post("/ingest/reindex-all", dependencies=[Depends(verify_internal_key)])
def reindex_all(background_tasks: BackgroundTasks) -> dict:
    settings = get_settings()
    pdf_dir = Path(settings.raw_pdfs_dir)
    if not pdf_dir.exists():
        raise HTTPException(status_code=404, detail=f"Directory not found: {pdf_dir}")

    def _run_all() -> None:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT slug, id::text FROM schemes")
                slug_to_id = {row[0]: row[1] for row in cur.fetchall()}
        for pdf in sorted(pdf_dir.glob("*.pdf")):
            scheme_id = slug_to_id.get(pdf.stem)
            ingest_pdf(pdf, scheme_id)

    background_tasks.add_task(_run_all)
    return {"status": "QUEUED", "directory": str(pdf_dir)}


@router.post("/retrieve")
def retrieve_endpoint(req: RetrieveRequest) -> dict:
    safe_limit = max(1, min(req.limit, 20))
    chunks = hybrid_search(req.query, limit=safe_limit)
    return {
        "results": [
            {
                "chunk_id": c.chunk_id,
                "scheme_id": c.scheme_id,
                "slug": c.slug,
                "source_file": c.source_file,
                "page": c.page,
                "section": c.section,
                "lang": c.lang,
                "content": c.content,
                "score": c.score,
            }
            for c in chunks
        ]
    }


@router.post("/chat", dependencies=[Depends(verify_internal_key)])
def chat_endpoint(req: ChatRequest) -> dict:
    return process_chat_message(
        message=req.message,
        preferred_lang=req.preferred_lang,
        stored_profile=req.profile,
        history=req.history,
    )


@router.post("/eval/run", dependencies=[Depends(verify_internal_key)])
def eval_run_endpoint() -> dict:
    return run_evaluation()
