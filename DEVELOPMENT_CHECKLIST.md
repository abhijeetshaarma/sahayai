# SahayAI — Development Checklist

## Phase 1: Foundation, Git & Documentation
- [x] Inspect workspace and verify CLI tools
- [x] Verify GitHub CLI authentication (`abhijeetshaarma` / `abhijeetshaarma01@gmail.com`)
- [x] Fix local Git email (`abhijeetshaarma01@gmail.com`)
- [x] Create `.gitignore`, `.env.example`, `LICENSE`, `CONTRIBUTING.md`
- [x] Create tracking docs (`PROJECT_STATUS.md`, `DEVELOPMENT_CHECKLIST.md`, `IMPLEMENTATION_LOG.md`, `TEST_REPORT.md`)
- [ ] Create `README.md`, `docs/architecture.md`, `docs/decisions.md`, `docs/data-sources.md`
- [ ] Create public GitHub repository `abhijeetshaarma/sahayai` and push initial commit

## Phase 2: Data & Scheme Knowledge Base (30–50 Real Schemes)
- [ ] Curate 36+ real Central & Odisha State schemes across farmers, students, women, senior citizens, health, housing, and small business in `data/schemes_seed.json`
- [ ] Document official sources in `docs/data-sources.md`
- [ ] Prepare scheme guideline PDFs in `data/raw_pdfs/` (including scanned sample for OCR testing)
- [ ] Create `data/eval_questions.json` and 10-question vector search sanity check set

## Phase 3: Infrastructure & CI/CD
- [ ] Root `docker-compose.yml` (`pgvector/pgvector:pg16`, `redis:7`, `core-service`, `ai-service`, `frontend`)
- [ ] `infra/` (`docker-compose.prod.yml`, `Caddyfile`, `deploy.sh`)
- [ ] `.github/workflows/ci.yml` (3 jobs: Java `mvn verify`, Python `ruff check` + `pytest`, Frontend `npm ci` + lint + build)

## Phase 4: `core-service` (Java 21 + Spring Boot 3)
- [ ] Flyway `V1__init.sql` (exact schema + HNSW & GIN indexes)
- [ ] Auth (`/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, BCrypt, JWT 15–30m + refresh, `CITIZEN`/`ADMIN`, `@PreAuthorize`, `@ControllerAdvice`)
- [ ] Profile (`GET/PUT /api/profile`, 11 fixed fields validation)
- [ ] Schemes & Seed Loader (`GET /api/schemes` paginated + filters, `schemes_seed.json` loader)
- [ ] Kleene 3-Valued Rule Engine (`RuleNode`, `ConditionNode`, `AllNode`, `AnyNode`, `NotNode`, 10 operators, `RuleParser`, `RuleValidator`, `NextQuestionSelector`, `POST /internal/eligibility/evaluate` with shared API key)
- [ ] Admin endpoints (`/api/admin/schemes`, rule update/validate, PDF upload + re-index trigger, ingestion jobs, eval trigger)
- [ ] Chat proxy & history (`POST /api/chat`, conversations/messages)
- [ ] Feedback (`POST /api/feedback`) & Document Checklist PDF export (`GET /api/export/checklist/{schemeId}`, `POST /api/export/checklist`)
- [ ] 40+ Rule Engine unit/regression tests + Testcontainers integration tests

## Phase 5: `ai-service` (Python 3.12 + FastAPI)
- [ ] Ingestion pipeline (`extract.py` PyMuPDF + Tesseract `eng`/`hin`/`ori` OCR, `clean.py`, `chunk.py` 300–500w / 50–80w overlap, `embed.py` `multilingual-e5-small` `passage:`/`query:`, `pipeline.py` idempotent + `ingestion_jobs`)
- [ ] `POST /ingest`, `scripts/ingest_all.py`, 10-question vector search sanity check ($\ge 7/10$ in top 5)
- [ ] Hybrid retrieval (pgvector cosine + PostgreSQL `tsvector` GIN with RRF)
- [ ] Unicode language detection (`U+0B00–U+0B7F` Odia, `U+0900–U+097F` Hindi, English)
- [ ] LLM provider abstraction (Gemini / Groq / OpenAI / offline fallback), structured JSON profile extraction, grounded citation generation
- [ ] 8-step chat orchestration + Evaluation harness (`eval_runs`)
- [ ] `ruff check` + `pytest` passing

## Phase 6: `frontend` (Next.js + Tailwind CSS)
- [ ] Multilingual UI (`en`, `hi`, `or`)
- [ ] Chat workspace with citations, eligibility badges, follow-up questions, feedback buttons, checklist PDF download, and Web Speech API voice toggle
- [ ] Schemes explorer, Citizen profile page, Login/Register pages
- [ ] Admin panel (PDF upload, rule editor/validator, re-index trigger, eval runner)
- [ ] `npm run lint` & `npm run build` passing

## Phase 7: Full Verification, Release & Final Report
- [ ] Run full Docker/local E2E verification across all user and admin flows
- [ ] Update `TEST_REPORT.md` with exact observed outputs
- [ ] Push all changes to `abhijeetshaarma/sahayai` and verify CI green
- [ ] Tag `v0.1.0` after MVP verification
