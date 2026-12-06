import logging
import time

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import router
from app.core.config import get_settings

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("sahayai.ai")

app = FastAPI(
    title="SahayAI AI Service",
    version="1.0.0",
    description="Multilingual PDF ingestion, hybrid pgvector+tsvector retrieval, LLM orchestration, speech adapters, and RAG evaluation",
)

settings = get_settings()
allowed_origins = [o.strip() for o in settings.cors_allowed_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def safe_internal_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error processing path=%s", request.url.path)
    return JSONResponse(
        status_code=500,
        content={"code": "INTERNAL_ERROR", "detail": "An unexpected internal error occurred"},
    )


@app.middleware("http")
async def structured_request_logging(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    ct = response.headers.get("content-type", "")
    if ct.startswith("application/json") and "charset" not in ct.lower():
        response.headers["content-type"] = "application/json; charset=utf-8"
    response.headers.setdefault("x-content-type-options", "nosniff")
    latency_ms = int((time.perf_counter() - start) * 1000)
    logger.info(
        "http_request method=%s path=%s status=%s latency_ms=%d",
        request.method,
        request.url.path,
        response.status_code,
        latency_ms,
    )
    return response


app.include_router(router)
