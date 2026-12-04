# SahayAI — Test & Verification Report

*All test commands and results recorded below reflect actual observed runs after final code edits.*

## 1. Core Service (`core-service/`)
- **Command:** `$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"; cd core-service; mvn verify`
- **Unit Tests (Maven Surefire):** **65 passed, 0 failed, 0 skipped**
  - `RuleEngineTest`: 54 tests (all 10 operators, Kleene 3-valued truth tables, type mismatches, missing fields, empty combinators, nested trees, boundaries, real-scheme regressions)
  - `RuleValidatorTest`: 5 tests
  - `NextQuestionSelectorTest`: 3 tests
  - `OfficeServiceTest`: 2 tests (Haversine nearest-first sorting, district/type filtering)
  - `ReminderDispatcherTest`: 1 test (Local Outbox dispatch when `SMTP_HOST` is unconfigured)
- **Integration Tests (Maven Failsafe + Testcontainers `pgvector/pgvector:pg16`):** **1/1 passed** (`CoreServiceIntegrationIT`)
  - Verified `/api/health`, Flyway `V1__init.sql` + `V2__offices_and_reminders.sql`, 36 seeded schemes, 15 seeded offices, `GET /api/schemes` (unfiltered & filtered), `@ControllerAdvice` `VALIDATION_ERROR`, `CITIZEN` register/login/refresh, `403` RBAC on `/api/admin/**`, 11-field profile validation, `ADMIN` scheme CRUD + rule validation, `X-Internal-API-Key` enforcement on `/internal/eligibility/evaluate`, `application/pdf` checklist export, `GET /api/offices` Haversine sorting, `POST/GET/DELETE /api/reminders`, and `GET/POST /api/webhooks/messaging` (Meta verify + JSON + Twilio XML).

## 2. AI Service (`ai-service/`)
- **Lint:** `.\.venv\Scripts\python.exe -m ruff check .` -> **All checks passed!**
- **Unit Tests:** `.\.venv\Scripts\python.exe -m pytest -v` -> **13 passed in 14.12s**
  - `test_chat_orchestrator.py`: 1 passed
  - `test_chunker.py`: 3 passed
  - `test_ingestion_idempotency.py`: 1 passed
  - `test_language.py`: 4 passed
  - `test_ocr_fallback.py`: 1 passed (real Tesseract OCR on `pm-kisan-scanned-sample.pdf`)
  - `test_speech_provider.py`: 3 passed (`BrowserFallbackSpeechProvider`, `CloudSpeechProvider` fallback, `/speech/capabilities`)

## 3. Ingestion & Vector Search Sanity Check
- **Ingestion:** `python scripts\ingest_all.py` ingested **37 PDFs** into `document_chunks` (`37` chunks).
- **10-Question Plain Cosine Vector Search:** **8/10 exact-page top-5 hits** (10/10 rank-1 scheme match; threshold $\ge 7/10$ passed).

## 4. Frontend (`frontend/`)
- **Lint:** `npm run lint` -> **No ESLint warnings or errors**
- **Build:** `npm run build` -> **Compiled successfully** (all 10 static routes including `/`, `/offices`, `/schemes`, `/profile`, `/admin`, `/login`, `/register`, plus PWA `manifest.json` and `sw.js`).

## 5. Live End-to-End Stack Verification (Phase 5)
- **Running Services:** `pgvector/pgvector:pg16` (`:5433`), `redis:7` (`:6380`), `core-service` (`:8080`), `ai-service` (`:8000`), `frontend` (`:3000`).
- **Observed Results:**
  - `GET /api/health` (`core-service`): `{"status": "UP", "database": "UP", "redis": "UP", "aiService": "UP", "schemesSeeded": 36, "chunksIndexed": 37, "officesSeeded": 15}`
  - `GET /health` (`ai-service`): `{"status": "UP", "database": "UP", "chunks_indexed": 37, "embedding_model": "intfloat/multilingual-e5-small", "llm_provider": "mock", "speech_provider": "browser"}`
  - `GET /speech/capabilities`: `browser` with `en-IN`, `hi-IN`, `or-IN`
  - Frontend + PWA routes (`/`, `/schemes`, `/offices`, `/profile`, `/login`, `/register`, `/admin`, `/manifest.json`, `/sw.js`): all HTTP `200 OK`
  - `GET /api/offices?state=Odisha&category=farmer&lat=20.29&lng=85.84`: `Mo Seba Kendra / CSC - Saheed Nagar` (`0.47 km`, 11 offices matched)
  - `POST /api/chat`: `en`, `hi`, `or` detected with 5 hybrid citations; `POST /api/feedback` -> `201`; `GET /api/export/checklist/{id}` -> `200` (`1159` bytes)
  - `POST/GET/DELETE /api/reminders`: `201` -> `1` listed -> `204` cancelled
  - `GET/POST /api/webhooks/messaging`: Meta verify `ok123`, JSON POST `200` (`['pmfby']`), Twilio form POST `200`
  - `POST /api/admin/eval/run`: `{"total_questions": 15, "retrieval_top5_recall": 1.0, "eligibility_accuracy": 1.0, "language_detection_accuracy": 1.0}`

## 6. GitHub Actions CI Verification (`v1.0.0`)
- **Workflow Run:** `47313856505` on `abhijeetshaarma/sahayai` (`main`, commit `1bc8a99`)
  - `Frontend (Next.js / Lint & Build)`: **PASSED** in 45s
  - `AI Service (Python 3.12 / Ruff & Pytest)`: **PASSED** in 2m4s
  - `Core Service (Java 21 / Maven)`: **PASSED** in 54s
