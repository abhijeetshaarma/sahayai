# SahayAI — Test & Verification Report

*All test commands and results recorded below reflect actual observed runs after final code edits.*

## 1. Core Service (`core-service/`)
- **Command:** `$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"; cd core-service; mvn verify`
- **Unit Tests (Maven Surefire):** **62 passed, 0 failed, 0 skipped**
  - `RuleEngineTest`: 54 tests (all 10 operators `eq`, `ne`, `lt`, `lte`, `gt`, `gte`, `in`, `not_in`, `between`, `exists`; Kleene `all`/`any`/`not` truth tables; type mismatches; missing fields; empty combinators; nested trees; boundary values; real-scheme regressions)
  - `RuleValidatorTest`: 5 tests (unknown field rejection, unknown operator rejection, malformed `between`/`in`)
  - `NextQuestionSelectorTest`: 3 tests (max `NEED_INFO` unlock count, deterministic tie-breaking by field priority, empty when none)
- **Integration Tests (Maven Failsafe + Testcontainers `pgvector/pgvector:pg16`):** **1/1 passed** (`CoreServiceIntegrationIT`)
  - Verified `/api/health`, Flyway `V1__init.sql`, 36 seeded schemes, `@ControllerAdvice` `VALIDATION_ERROR`, `CITIZEN` register/login/refresh, `403` RBAC on `/api/admin/**`, 11-field profile validation, `ADMIN` scheme CRUD + rule validation, `X-Internal-API-Key` enforcement on `/internal/eligibility/evaluate`, and `application/pdf` checklist export.

## 2. AI Service (`ai-service/`)
- **Lint:** `.\.venv\Scripts\python.exe -m ruff check .` -> **All checks passed!**
- **Unit Tests:** `.\.venv\Scripts\python.exe -m pytest -v` -> **10 passed in 8.38s**
  - `test_chat_orchestrator.py`: 1 passed
  - `test_chunker.py`: 3 passed (non-empty chunks, overlap preservation, repeated header/footer + hyphenation cleaning)
  - `test_ingestion_idempotency.py`: 1 passed (ingesting same PDF twice produces identical chunk count)
  - `test_language.py`: 4 passed (Odia `U+0B00–U+0B7F`, Hindi `U+0900–U+097F`, English default, empty fallback)
  - `test_ocr_fallback.py`: 1 passed (real Tesseract OCR triggered on `pm-kisan-scanned-sample.pdf`)

## 3. Ingestion & Vector Search Sanity Check
- **Ingestion:** `python scripts\ingest_all.py` ingested all **37 PDFs** into `document_chunks` (`37` total chunks linked to `schemes`).
- **10-Question Plain Cosine Vector Search (`scripts\sanity_check_retrieval.py`):**
  - **8/10 exact-page top-5 hits** (`q01`, `q02`, `q04`, `q05`, `q06`, `q07`, `q09`, `q10` matched exact expected scheme + page in top 5; `q03` and `q08` matched exact scheme at rank #1 on adjacent page `p.1`). Threshold $\ge 7/10$ **PASSED**.

## 4. Frontend (`frontend/`)
- **Lint:** `npm run lint` -> **No ESLint warnings or errors**
- **Build:** `npm run build` -> **Compiled successfully** (static prerendered routes `/`, `/admin`, `/login`, `/profile`, `/register`, `/schemes`)

## 5. Live End-to-End Stack Verification (Continuation Run)
- **Services Running:** `pgvector/pgvector:pg16` (`:5433`), `redis:7` (`:6380`), `core-service` (`:8080`), `ai-service` (`:8000`), `frontend` (`:3000`).
- **Observed Results:**
  - `GET /api/health` (`core-service`): `UP` (`database: UP`)
  - `GET /health` (`ai-service`): `{'status': 'UP', 'service': 'ai-service', 'database': 'UP'}`
  - `GET` frontend routes `/`, `/schemes`, `/profile`, `/login`, `/register`, `/admin`: all HTTP `200 OK`
  - `GET /api/schemes?size=50`: `totalElements: 36`; `GET /api/schemes?category=farmer&state=Odisha`: `totalElements: 6`
  - `POST /api/chat` (EN): `lang='en'`, 5 hybrid retrieval citations
  - `POST /api/chat` (HI): `lang='hi'`
  - `POST /api/chat` (OR): `lang='or'`
  - `POST /api/feedback`: HTTP `201`
  - `GET /api/export/checklist/{schemeId}`: HTTP `200`, `application/pdf`, `1159` bytes
  - `GET /api/admin/ingestion-jobs`: `37` jobs
  - `POST /api/admin/eval/run` (`ADMIN` JWT): `{"total_questions": 15, "retrieval_top5_recall": 1.0, "eligibility_accuracy": 1.0, "language_detection_accuracy": 1.0}`

## 6. GitHub Actions CI Verification
- **Workflow Run:** `47208924576` on `abhijeetshaarma/sahayai` (`main`)
  - `Core Service (Java 21 / Maven)`: **PASSED** in 1m16s
  - `Frontend (Next.js / Lint & Build)`: **PASSED** in 34s
  - `AI Service (Python 3.12 / Ruff & Pytest)`: **PASSED** in 2m2s
