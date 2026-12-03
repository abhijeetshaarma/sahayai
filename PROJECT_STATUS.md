# SahayAI — Project Status

**Last Updated:** 2026-12-04  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** MVP Complete & Verified Locally — Ready for CI & Deployment Target Confirmation

## Verified Components
1. `core-service/` — Java 21 + Spring Boot 3 (Flyway `V1__init.sql`, JWT + Refresh, BCrypt, `@PreAuthorize`, `@ControllerAdvice`, 11-field Profile API, 36-scheme Seed Loader, Kleene 3-valued Rule Engine with 54 unit tests + Next-Question Selector + Rule Validator, Admin CRUD + PDF upload/reindex/eval triggers, Checklist PDF export, Testcontainers `pgvector/pgvector:pg16` IT).
2. `ai-service/` — Python 3.12 + FastAPI (PyMuPDF + Tesseract OCR fallback, cleaner, 300–500w/50–80w-overlap chunker, `intfloat/multilingual-e5-small` embeddings with `passage:`/`query:` prefixes, idempotent `document_chunks` + `ingestion_jobs`, hybrid pgvector HNSW + `tsvector` GIN RRF retrieval, Unicode EN/HI/OR detector, pluggable LLM provider, 8-step chat orchestrator, `eval_runs` harness).
3. `frontend/` — Next.js 15 + Tailwind CSS (Multilingual EN/HI/OR UI, chat with citations & eligibility badges, browser Web Speech API voice stretch, schemes directory, 11-field profile editor, auth pages, admin console).
4. `data/` & `docs/` — 36 real Central & Odisha schemes in `data/schemes_seed.json`, 37 PDFs in `data/raw_pdfs/` (including scanned OCR sample), `data/eval_questions.json`, `docs/architecture.md`, `docs/decisions.md`, `docs/data-sources.md`, `docs/api.md`, `docs/setup.md`, `docs/deployment.md`, `docs/troubleshooting.md`.
5. `infra/` & `.github/workflows/ci.yml` — Production Docker Compose + Caddyfile + 3-job GitHub Actions CI pipeline.

## Pending Human Input (Optional for Public Hosting / Live External LLM)
- External LLM API key (`LLM_PROVIDER` = `gemini` / `groq` / `openai`) if switching from the offline `mock` grounded synthesizer.
- Approval of cloud/VPS hosting target before provisioning external deployment infrastructure.
