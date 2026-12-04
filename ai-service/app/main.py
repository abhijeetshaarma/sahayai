import logging
import time

from fastapi import FastAPI, Request

from app.api.routes import router

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("sahayai.ai")

app = FastAPI(
    title="SahayAI AI Service",
    version="1.0.0",
    description="Multilingual PDF ingestion, hybrid pgvector+tsvector retrieval, LLM orchestration, speech adapters, and RAG evaluation",
)


@app.middleware("http")
async def structured_request_logging(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    ct = response.headers.get("content-type", "")
    if ct.startswith("application/json") and "charset" not in ct.lower():
        response.headers["content-type"] = "application/json; charset=utf-8"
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
