# Architecture & Design Decisions Log

## ADR-001: Keep `core-service` (Spring Boot) + `ai-service` (FastAPI) Split
- **Decision:** Maintain the two-backend microservice split rather than collapsing everything into FastAPI.
- **Rationale:** Java 21 / Spring Boot 3 provides strong typing, Flyway migration discipline, BCrypt/JWT RBAC (`@PreAuthorize`), and a clean object-oriented Composite/Strategy Kleene rule engine; Python 3.12 / FastAPI excels at PyMuPDF/Tesseract ingestion, `sentence-transformers` embeddings, and LLM orchestration.

## ADR-002: Kleene Three-Valued Logic for Eligibility
- **Decision:** Model rule evaluation using `TRUE`, `FALSE`, `UNKNOWN` mapped to `ELIGIBLE`, `NOT_ELIGIBLE`, `NEED_INFO`.
- **Rationale:** Binary logic falsely rejects citizens when fields like `annual_income` or `land_acres` haven't been provided yet. Kleene logic preserves `UNKNOWN` across `all`/`any`/`not` and surfaces exact missing fields for follow-up questions.

## ADR-003: Single PostgreSQL 16 + `pgvector` Database
- **Decision:** Store relational entities, JSONB rules/profiles, `vector(384)` embeddings (HNSW), and `tsvector` full-text indexes (GIN) in one PostgreSQL 16 instance.
- **Rationale:** Simplifies local development, atomic transactions, and hybrid RRF retrieval without managing a separate vector database.

## ADR-004: Pluggable LLM Provider with Offline Grounded Fallback
- **Decision:** Abstract LLM calls behind a provider interface supporting `gemini`, `groq`, `openai`, and `mock` (deterministic grounded synthesizer + regex/keyword extractor).
- **Rationale:** Enables zero-vendor-lock-in swapping via `.env` and allows automated CI/E2E verification even when no paid external LLM key is provisioned.

## ADR-005: Multilingual E5 Prefixes (`passage: ` and `query: `)
- **Decision:** Always prepend `passage: ` when embedding document chunks and `query: ` when embedding search queries with `intfloat/multilingual-e5-small`.
- **Rationale:** Required by the E5 bi-encoder training objective to prevent silent cosine similarity degradation across English, Hindi, and Odia.
