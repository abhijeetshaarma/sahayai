# SahayAI — Development Checklist

## Phase 1: Foundation, Git & Documentation
- [x] Inspect workspace and verify CLI tools
- [x] Verify GitHub CLI authentication (`abhijeetshaarma` / `abhijeetshaarma01@gmail.com`)
- [x] Fix local Git email (`abhijeetshaarma01@gmail.com`)
- [x] Create `.gitignore`, `.env.example`, `LICENSE`, `CONTRIBUTING.md`
- [x] Create tracking docs (`PROJECT_STATUS.md`, `DEVELOPMENT_CHECKLIST.md`, `IMPLEMENTATION_LOG.md`, `TEST_REPORT.md`)
- [x] Create `README.md`, `docs/architecture.md`, `docs/decisions.md`, `docs/data-sources.md`, `docs/api.md`, `docs/setup.md`, `docs/deployment.md`, `docs/troubleshooting.md`
- [x] Create public GitHub repository `abhijeetshaarma/sahayai` and push initial commit

## Phase 2: Data & Scheme Knowledge Base (30–50 Real Schemes)
- [x] Curate 36 real Central & Odisha State schemes across farmers, students, women, senior citizens, health, housing, and small business in `data/schemes_seed.json`
- [x] Document official sources in `docs/data-sources.md`
- [x] Prepare 37 scheme guideline PDFs in `data/raw_pdfs/` (including scanned sample for OCR testing)
- [x] Create `data/eval_questions.json` (15 evaluation questions + 10-question vector search sanity check set)

## Phase 3: Infrastructure & CI/CD
- [x] Root `docker-compose.yml` (`pgvector/pgvector:pg16`, `redis:7`, `core-service`, `ai-service`, `frontend`)
- [x] `infra/` (`docker-compose.prod.yml`, `Caddyfile`, `deploy.sh`)
- [x] `.github/workflows/ci.yml` (3 jobs: Java `mvn verify`, Python `ruff check` + `pytest`, Frontend `npm ci` + lint + build)

## Phase 4: `core-service` (Java 21 + Spring Boot 3)
- [x] Flyway `V1__init.sql` (exact schema + HNSW & GIN indexes)
- [x] Auth (`/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, BCrypt, JWT 30m + refresh, `CITIZEN`/`ADMIN`, `@PreAuthorize`, `@ControllerAdvice`)
- [x] Profile (`GET/PUT /api/profile`, 11 fixed fields validation)
- [x] Schemes & Seed Loader (`GET /api/schemes` paginated + filters, `schemes_seed.json` loader)
- [x] Kleene 3-Valued Rule Engine (`RuleNode`, `ConditionNode`, `AllNode`, `AnyNode`, `NotNode`, 10 operators, `RuleParser`, `RuleValidator`, `NextQuestionSelector`, `POST /internal/eligibility/evaluate` with shared API key)
- [x] Admin endpoints (`/api/admin/schemes`, rule update/validate, PDF upload + re-index trigger, ingestion jobs, eval trigger)
- [x] Chat proxy & history (`POST /api/chat`, conversations/messages)
- [x] Feedback (`POST /api/feedback`) & Document Checklist PDF export (`GET /api/export/checklist/{schemeId}`, `POST /api/export/checklist`)
- [x] 62 unit/regression tests (54 in `RuleEngineTest`, 5 in `RuleValidatorTest`, 3 in `NextQuestionSelectorTest`) + Testcontainers `CoreServiceIntegrationIT`

## Phase 5: `ai-service` (Python 3.12 + FastAPI)
- [x] Ingestion pipeline (`extract.py` PyMuPDF + Tesseract OCR, `clean.py`, `chunk.py` 300–500w / 50–80w overlap, `embed.py` `multilingual-e5-small` `passage:`/`query:`, `pipeline.py` idempotent + `ingestion_jobs`)
- [x] `POST /ingest`, `scripts/ingest_all.py`, 10-question vector search sanity check (8/10 exact-page top-5, 10/10 rank-1 scheme)
- [x] Hybrid retrieval (pgvector cosine + PostgreSQL `tsvector` GIN with RRF)
- [x] Unicode language detection (`U+0B00–U+0B7F` Odia, `U+0900–U+097F` Hindi, English)
- [x] LLM provider abstraction (Gemini / Groq / OpenAI / offline `mock` fallback), structured JSON profile extraction, grounded citation generation
- [x] 8-step chat orchestration + Evaluation harness (`eval_runs`)
- [x] `ruff check .` + `pytest -v` passing (10/10)

## Phase 6: `frontend` (Next.js + Tailwind CSS)
- [x] Multilingual UI (`en`, `hi`, `or`)
- [x] Chat workspace with citations, eligibility badges, follow-up questions, feedback buttons, checklist PDF download, and Web Speech API voice toggle
- [x] Schemes explorer, Citizen profile page, Login/Register pages
- [x] Admin panel (PDF upload, rule editor/validator, re-index trigger, eval runner)
- [x] `npm run lint` & `npm run build` passing

## Phase 7: Full Verification, Release & Final Report
- [x] Run full live E2E verification across `core-service`, `ai-service`, `frontend`, `pgvector/pgvector:pg16`, and `redis:7`
- [x] Update `TEST_REPORT.md` with exact observed outputs
- [x] Push all changes to `abhijeetshaarma/sahayai` and verify CI green (Run `47208924576`)
- [x] Tag `v0.1.0` after CI passes
