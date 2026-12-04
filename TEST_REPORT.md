# SahayAI — Test & Verification Report

*All test commands and results recorded below reflect actual observed runs after final code edits.*

## 1. Core Service (`core-service/`)
- **Command:** `$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"; cd core-service; mvn verify`
- **Unit Tests (Maven Surefire):** **66 passed, 0 failed, 0 skipped**
  - `RuleEngineTest`: 55 tests (all 10 operators, Kleene 3-valued truth tables, type mismatches, missing fields, empty combinators, nested trees, boundaries, and real-scheme regressions including PMAY-U 2.0 & PMAY-G `NEED_INFO` checks)
  - `RuleValidatorTest`: 5 tests
  - `NextQuestionSelectorTest`: 3 tests
  - `OfficeServiceTest`: 2 tests
  - `ReminderDispatcherTest`: 1 test
- **Integration Tests (Maven Failsafe + Testcontainers `pgvector/pgvector:pg16`):** **1/1 passed** (`CoreServiceIntegrationIT`)
  - Verified `V1__init.sql` + `V2__offices_and_reminders.sql` + `V3__update_housing_rules.sql`, `/api/health`, `/api/schemes`, Auth/JWT/RBAC, 11+2 profile fields, `pmay-urban` returning `NEED_INFO` for `{"occupation":"student","annual_income":499999}`, PDF checklist export, `/api/offices`, `/api/reminders`, and `/api/webhooks/messaging`.

## 2. AI Service (`ai-service/`)
- **Lint:** `.\.venv\Scripts\python.exe -m ruff check .` -> **All checks passed!**
- **Unit Tests:** `.\.venv\Scripts\python.exe -m pytest -v` -> **15 passed in 11.98s**
  - Includes new tests in `test_chat_orchestrator.py` verifying `< 5 lakhs` -> `499999`, empty `(Docs: )` omission, duplicate reference removal, and `NOT_ELIGIBLE` citation filtering.

## 3. UTF-8 Re-Ingestion & Vector Search Sanity Check
- **Re-Ingestion:** `python scripts\ingest_all.py` re-ingested all **37 PDFs** into `document_chunks` (`total_chunks = 37`, `mojibake_rows = 0`, verified Hindi & Odia Unicode intact in PostgreSQL).
- **10-Question Plain Cosine Vector Search:** **8/10 exact-page top-5 hits** (`pm-kisan.pdf:p1` ranked #1 at `0.863`, threshold $\ge 7/10$ passed).

## 4. Frontend (`frontend/`)
- **Lint:** `npm run lint` -> **No ESLint warnings or errors**
- **Build:** `npm run build` -> **Compiled successfully** (10 static routes including `react-markdown`, `remark-gfm`, interactive tabs, collapsible hero, quick-reply card, humanized profile pills, `/offices`, and PWA assets).

## 5. Live End-to-End Bugfix Verification (`:3000`, `:8080`, `:8000`)
- `GET /api/health`, `GET /health`, `GET http://localhost:3000/` -> `UP` / `200 OK` (36 schemes, 37 chunks)
- `POST /api/chat` (`"I am a B.Tech student with less than 5 lakhs income"`):
  - Extracted `{'occupation': 'student', 'annual_income': 499999.0, 'education_level': 'graduate'}`
  - `pmay-urban` returned `NEED_INFO` with `missingFields: ['residence_type', 'owns_pucca_house']`
  - Answer omitted `(Docs: )` and `Grounded Official References`; `sources` filtered to `['pm-vidyalaxmi', 'ayushman-bharat-pmjay', 'pmay-urban']` (zero `NOT_ELIGIBLE` schemes)
- `POST /api/chat` (Hindi & Odia) & `POST /retrieve`: zero `????` mojibake
- `POST /api/admin/eval/run`: `{"total_questions": 15, "retrieval_top5_recall": 1.0, "eligibility_accuracy": 1.0, "language_detection_accuracy": 1.0}`
