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

## 6. Post-Fix Regression Sweep, Fresh Evaluation & Compose Validation (2026-12-06)
- **Compose Config Validation:** `docker compose --env-file .env.example config -q` and `docker compose -f infra/docker-compose.prod.yml --env-file .env.example config -q` -> **exited 0**.
- **Core Service:** `mvn verify` -> **BUILD SUCCESS** (`66` unit tests + `1` Testcontainers `CoreServiceIntegrationIT` passed).
- **AI Service:** `ruff check .` -> **All checks passed!**; `pytest -v` (with `PSYCOPG_IMPL=python` and `C:\Program Files\PostgreSQL\18\bin` on Windows `PATH`) -> **15 passed in 25.55s**.
- **Frontend:** `npm run lint` -> **No ESLint warnings or errors**; `npm run build` -> **Compiled successfully** (10 static routes).
- **Fresh Evaluation Harness (`ai-service/scripts/run_eval.py`):** Persisted run `13532787-efaf-419b-bcfa-c8e27e00e610` in `eval_runs` (`total_questions: 15`, `retrieval_top5_recall: 1.0`, `eligibility_accuracy: 1.0`, `language_detection_accuracy: 1.0`).
- **Live E2E Sweep (`:3000`, `:8080`, `:8000`):** Verified `/api/health`, `/health`, `/speech/capabilities`, `/`, `/schemes`, `/offices`, `/profile`, citizen registration, `36` seeded schemes, `15` Odisha offices, EN `< 5 lakhs` -> `499999.0` + `pmay-urban=NEED_INFO` + filtered citations + zero `(Docs: )`, HI/OR UTF-8 chat replies (zero `????`), checklist PDF download (`1159` bytes), feedback, reminder create/cancel, Meta/Twilio webhook GET+POST, and `GET /api/admin/eval-runs` (`5` recorded runs).

## 7. Multilingual Accuracy, Real Data Audit & Final Polish (2026-12-06)
- **Core Service (`mvn verify`):** `66` unit tests + `1` Testcontainers `CoreServiceIntegrationIT` -> **BUILD SUCCESS**.
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **17 passed in 10.00s** (including Indic numeral extraction for Odia `୩୦`/`୧.୫`, Hindi `अनुसूचित जाति`, `Cuttack` district resolution, `No certified disability.` -> `false`, and bare follow-up `history` handling).
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; compiled 10 static routes cleanly.
- **Evaluation Harness (`ai-service/scripts/run_eval.py`):** Run `26e4a51a-d7e8-47fd-9010-cdef7519ea7c` persisted in `eval_runs` (`15/15`: `1.0` top-5 retrieval recall, `1.0` eligibility accuracy, `1.0` language detection accuracy).
- **Live Multilingual Multi-Turn E2E (`:3000`, `:8080`, `:8000`):** Verified `/api/health`, `/health`, `/speech/capabilities`, all 5 frontend routes (`/`, `/schemes`, `/offices`, `/profile`, `/admin`), EN multi-turn (`Cuttack` -> `Odisha`, `< 5 lakhs` -> `499999.0`, `No certified disability.` -> `disability: false`), HI sample (`SC`, `student`, `150000.0`, `lang=hi`), OR sample + multi-turn (`age: 30`, `Odisha`, `female`, `150000.0`, `"ମୋର ପକ୍କା ଘର ନାହିଁ।"` -> `owns_pucca_house: false`, `lang=or`), PDF export (`1159` bytes), feedback, reminders, and Meta/Twilio webhook.

## 8. Performance, Caching & Security Hardening Verification (2026-12-06)
- **Core Service (`mvn verify`):** `68` unit tests (`VersionedCacheServiceTest` +2) + `1` Testcontainers `CoreServiceIntegrationIT` (with security header & PDF magic-header `400` assertions) -> **BUILD SUCCESS**.
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **19 passed in 11.14s** (added `test_security.py`: `401` internal API key check, `.pdf` ingest rejection, `413` oversized upload check, `nosniff` + `charset=utf-8`).
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; production build succeeded across 10 static routes.
- **Secret Hygiene:** `git ls-files .env` empty; secret pattern `git grep` clean.
- **Live Redis Cache, Rate Limit & Security Verification (`:3000`, `:8080`, `:8000`):**
  - Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`), internal endpoint `401` without API key, citizen RBAC `403` on `/api/admin/eval-runs`, spoofed `.pdf` upload `400`, and `X-RateLimit-Limit` (`30` auth / `120` chat & eval).
  - Redis cache latency & keys (`sahayai-redis`): chat `cold=9293ms` -> `warm=410ms`, evaluate `warm=16ms`; verified `sahayai:catalog:version`, `sahayai:schemes:v2:*`, `sahayai:eval:v2:*`, and `sahayai:chat:v2:{en|hi|or}:*` keys in Redis.

## 9. Final End-to-End Audit & Documentation Sync (2026-12-06)
- **Core Service (`mvn verify`):** `68` unit tests + `1` Testcontainers `CoreServiceIntegrationIT` -> **BUILD SUCCESS** (`47.39s`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **19 passed in 11.47s**.
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; production build succeeded across 10 static routes.
- **Live Stack & E2E Verification (`:3000`, `:8080`, `:8000`):** Verified security headers (`nosniff`, `DENY`), internal `401`, citizen `403`, rate-limit headers (`X-RateLimit-Limit`), spoofed `.pdf` `400`, Redis cache (`chat cold=8318ms` -> `warm=596ms`, `eval warm=17ms`), EN/HI/OR multi-turn extraction & UTF-8 integrity, `36` schemes, `15` offices, PDF export (`1159` bytes), feedback, reminders, and webhooks.

## 10. Pan-India (77 Schemes / 36 States+UTs) & 22 Scheduled Languages Verification (2026-12-06)
- **Core Service (`mvn verify`):** `70` unit tests (`LanguageAndStateRegistryTest` +2) + `1` Testcontainers `CoreServiceIntegrationIT` (`77` schemes, `23` languages, `36` States+UTs, Maharashtra/Odisha state isolation, Tamil registration) -> **BUILD SUCCESS** (`01:03 min`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **22 passed in 11.11s** (all Indian Unicode blocks, shared Devanagari/Bengali/Arabic fallbacks, Marathi lexical check, Pan-India state & Marathi/Telugu/Indic extraction).
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; compiled all 10 static routes cleanly with searchable 22-language selector and 36-jurisdiction State/UT filters.
- **Full Pan-India Ingestion (`scripts/ingest_all.py`):** Ingested all **78 subsetted PDFs** (`9.4 MB` total via `doc.subset_fonts()`, `77` Central/State/UT schemes + OCR sample) into `pgvector` (`document_chunks = 78`, zero errors).
- **25-Question Evaluation Harness (`run_eval.py`):** Run `0de79ca1-9275-430b-b410-57576c0e5a17` persisted in `eval_runs` with **25/25 (`1.0` top-5 retrieval recall, `1.0` eligibility accuracy, `1.0` language detection accuracy across `en`, `hi`, `or`, `ta`, `te`, `bn`, `mr`, `gu`, `kn`, `ml`, `pa`)**.
- **Live Pan-India E2E Sweep (`:3000`, `:8080`, `:8000`):** Verified `77` schemes, `78` chunks, `35` Pan-India offices, `23` languages, `36` States+UTs, all 6 SSR routes (`200`), live journeys in Tamil (`Tamil Nadu`), Marathi (`Maharashtra`), Bengali (`West Bengal`), Telugu (`Telangana`), Hindi, Odia, and English, plus PDF download, feedback, reminders, and webhooks.

## 11. UI/UX Upgrade, Glass-Box Rule Audit Trail, Benefit Stacker & What-If Simulator Verification (2026-12-07)
- **Core Service (`mvn verify`):** `73` unit tests (`RuleTraceAndBenefitStackerTest` +3) + `1` Testcontainers `CoreServiceIntegrationIT` (including `/internal/eligibility/evaluate`, `/api/schemes/evaluate` `benefitStack` & `ruleTrace`, and `/api/schemes/{id}/citations`) -> **BUILD SUCCESS** (`48.244 s`, exit code `0`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **22 passed, 1 warning in 26.90s** (including `benefit_stack` and chunk `snippet` forwarding assertions in `test_chat_orchestrator.py`).
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; production build succeeded across all 10 static routes with unified `Navbar` language selector, 3-column Quick Explore strip, State/UT pill, `#059669` Send button, `RuleProofDrawer`, `BenefitStackerBanner`, and `WhatIfDrawer`.
- **Live Stack E2E Verification (`:3000`, `:8080`, `:8000`):**
  - `GET /api/health` -> `UP` (`schemesSeeded: 77`, `chunksIndexed: 78`, `officesSeeded: 35`); `GET /health` -> `UP`; `GET http://localhost:3000/` -> `200 OK` (verified `unified-language-selector`, `state-scope-selector`, `quick-explore-grid`, `chat-send-btn` markers).
  - `POST /api/chat` (`state: "Odisha"`, Odisha senior farmer aged 65, 2 acres, ₹80,000 income): returned `state: "Odisha"`, structured `ruleTrace` on evaluated schemes, and `benefitStack` (`estimatedAnnualDirectCashInr: 22000`, `rawAnnualDirectCashBeforeDeductionInr: 28000`, `estimatedHealthCoverInr: 500000`, conflicts `['HEALTH_HOSPITALIZATION_COVER', 'SOCIAL_SECURITY_PENSION']`).
  - `GET /api/schemes/{id}/citations?limit=3` -> returned real PDF chunk snippet from `antyodaya-gruha-odisha.pdf`.
  - `POST /api/schemes/evaluate` (What-If simulation `Maharashtra`, female, 32, ₹1,80,000) -> `ELIGIBLE: 8`, `estimatedAnnualDirectCashInr: 21600`, `ladki-bahin-maharashtra=ELIGIBLE`, `subhadra-yojana-odisha=NOT_ELIGIBLE` with `FALSE` trace check.

## 12. Document Readiness Checklist, Scheme Comparison Matrix & Final Verification (2026-12-08)
- **Core Service (`mvn verify`):** `75` unit tests (`ChecklistPdfServiceTest` +2 verifying OpenPDF text readiness `%`, `[READY]`/`[MISSING]`, `₹ -> Rs.` sanitization, and alias matching) + `1` Testcontainers `CoreServiceIntegrationIT` (verifying `pm-kisan.documentsRequired[0]` & `applyUrl` seed backfill, `?checkedDocs=` single PDF, and `POST /api/export/checklist` combined PDF) -> **BUILD SUCCESS** (`53.160 s`, exit code `0`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **22 passed, 1 warning in 16.07s**.
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; production build succeeded across all 10 static routes (`/` and `/schemes` updated with `DocumentReadinessWidget` and `SchemeComparisonBarAndModal`).
- **Live Stack E2E & Eval Verification (`:3000`, `:8080`, `:8000`):**
  - `GET /api/health` -> `UP` (`schemesSeeded: 77`, `chunksIndexed: 78`, `officesSeeded: 35`); `GET /health` -> `UP`; `GET http://localhost:3000/` & `/schemes` -> `200 OK`.
  - `GET /api/schemes?size=100` -> verified `pm-kisan` backfilled `documentsRequired` (`4` documents) and `applyUrl: https://pmkisan.gov.in/`.
  - `POST /api/chat` (`state: "Odisha"`, senior farmer) -> `ELIGIBLE: 15`, `pm-kisan docs: 4`, `netCash: 22000`, `conflicts: ['HEALTH_HOSPITALIZATION_COVER', 'SOCIAL_SECURITY_PENSION']`.
  - `GET /api/export/checklist/{pmk_id}?checkedDocs=Aadhaar+Card&checkedDocs=Bank+Passbook` (`572` extracted chars) & `POST /api/export/checklist` combined 2-scheme PDF (`1058` extracted chars): both `%PDF-` valid, verified `"Document Readiness:"`, `"[READY]"`, `"[MISSING]"`, and zero `"????"` via PyMuPDF.
  - `POST /api/admin/eval/run`: run `75e1d3f4-6540-4173-ba27-e3a12b7516c2` -> `total_questions: 25`, `retrieval_top5_recall: 1.0`, `eligibility_accuracy: 1.0`, `language_detection_accuracy: 1.0`.

## 13. Application Action Plan, Printable Summary & Final Release Audit (2026-12-08)
- **Core Service (`mvn verify`):** `75` unit tests (`ChecklistPdfServiceTest` including `Bank Passbook (Aadhaar-seeded)` parenthetical-normalization assertions) + `1` Testcontainers `CoreServiceIntegrationIT` -> **BUILD SUCCESS** (`01:03 min`, exit code `0`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **22 passed, 1 warning in 19.09s**.
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; production build succeeded across all 10 static routes (`/` includes `ActionPlanDrawer` and `PrintSummaryModal`, `globals.css` includes `@media print` styling).
- **Live Stack E2E Verification (`:3000`, `:8080`, `:8000`):**
  - `GET /api/health` -> `UP` (`schemesSeeded: 77`, `chunksIndexed: 78`, `officesSeeded: 35`); `GET /health` -> `UP`; `GET http://localhost:3000/` & `/schemes` -> `200 OK`.
  - EN `< 5 lakhs` (`"I am a B.Tech student in Cuttack with less than 5 lakhs income"`): extracted `annual_income: 499999.0`, `state: Odisha`, `pmay-urban=NEED_INFO` (`4` trace checks, `missingFields: ['residence_type', 'owns_pucca_house']`), omitted `(Docs: )` and `Grounded Official References`.
  - Odisha senior farmer (`65`, `2 acres`, `Rs 80000`): `netCash: 22000`, conflicts `['HEALTH_HOSPITALIZATION_COVER', 'SOCIAL_SECURITY_PENSION']`, `pm-kisan` `4` docs + `deadline: 2026-12-31`, citations verified.
  - Checklist PDF (`checkedDocs=Aadhaar Card` only): `%PDF-` valid, PyMuPDF confirmed `"Document Readiness: 1 / 4 Ready (25%)"`, `"[MISSING] Bank Passbook (Aadhaar-seeded)"`, and zero `"????"`.
  - Verified `POST /api/feedback` (`201`) and What-If `POST /api/schemes/evaluate` (`Maharashtra` female age 32 ₹1.8L -> `8` eligible, `estimatedAnnualDirectCashInr >= 18000`).

## 14. Match Strength Ranking, Deduplicated Master Document Kit & Final Release Verification (2026-12-08)
- **Core Service (`mvn verify`):** `76` unit tests (`RuleTraceAndBenefitStackerTest` +1) + `1` Testcontainers `CoreServiceIntegrationIT` (asserting `ELIGIBLE` first ranking, `verifiedConditions`, `totalConditions`, and `estimatedBenefitInr`) -> **BUILD SUCCESS** (`01:04 min`, exit code `0`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **22 passed, 1 warning in 19.19s**.
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; production build succeeded cleanly across all 10 static routes with `MasterDocumentKitDrawer`, `sortEligibilityItems`, `getMatchProgress`, and `Show all` expansion.
- **Live Stack E2E Verification (`:3000`, `:8080`, `:8000`):**
  - `GET /api/health` -> `UP` (`aiService: UP`, `schemesSeeded: 77`, `chunksIndexed: 78`, `officesSeeded: 35`); `GET /health` -> `UP`; `GET http://localhost:3000/` & `/schemes` -> `200 OK`.
  - Odisha senior farmer `POST /api/chat`: `ELIGIBLE` ordered first, `NEED_INFO` monotonically sorted by missing field count (`[1, 1, 1, 2, 2]`, top `mamata-odisha` at `3/4` verified), `pm-kisan` `estimatedBenefitInr: 6000` (`₹6,000/yr`), `benefitStack.estimatedAnnualDirectCashInr: 22000`, citations valid, readiness PDF `Document Readiness: 1 / 4 Ready (25%)` (zero `????`), `POST /api/feedback` (`201`), and What-If `POST /api/schemes/evaluate` (`8` eligible).

## 15. Saved Scheme Shortlist & Deadline Urgency Indicators (2026-12-10)
- **Core Service (`mvn verify`):** `76` unit tests + `1` Testcontainers `CoreServiceIntegrationIT` (with Flyway `V5__saved_shortlist.sql`, `GET 401` / `POST 201` / `GET 200` / `PUT 200` / `DELETE 204` `/api/shortlist`, and `GET /api/schemes?urgency=rolling|dated&sortBy=deadline`) -> **BUILD SUCCESS** (`50.058 s`, exit code `0`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **22 passed, 1 warning in 20.35s**.
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; production build succeeded cleanly across all 10 static routes (`/` `68 kB`, `/schemes` `5.03 kB`) with `SavedShortlistDrawer`, `DeadlineStatusBadge`, `Navbar` shortlist counter badge, and card shortlist/urgency controls.
- **Live Stack E2E Verification (`:3000`, `:8080`, `:8000`):**
  - `GET /api/health` -> `UP` (`schemesSeeded: 77`, `chunksIndexed: 78`, `officesSeeded: 35`); `GET /health` -> `UP`; all 6 SSR routes (`/`, `/schemes`, `/offices`, `/profile`, `/login`, `/register`) -> `200 OK` with rendered `navbar-shortlist-btn` and `schemes-urgency-filter`.
  - `/api/schemes` urgency buckets (`sortBy=deadline`): `approaching=1` (`pm-kisan`), `upcoming=1` (`pm-surya-ghar`), `rolling=67`, `past=8`, `dated=2` (`77` schemes accounted cleanly).
  - Citizen Shortlist persistence (`POST /api/shortlist/{id}`, `PUT /api/shortlist`, `GET`, `DELETE`, `401` when unauthenticated) verified end-to-end.
  - EN/HI/OR UTF-8 chat (`eligible=7`, `needInfo=19`, `topNeedMissing=[1, 1, 1, 1]`, `cashINR=10000`), combined checklist PDF (`984` extracted chars, zero `????`), What-If evaluation, and feedback (`201`) all passed.

## 16. Critical Correctness, Trust, UX Rebuild & Novelty Features Verification (2026-12-10)
- **Core Service (`mvn verify`):** `78` unit tests (including strict `ELIGIBLE` zero-partial-rule invariant & near-miss tests in `RuleEngineTest` and `RuleTraceAndBenefitStackerTest`) + `1` Testcontainers `CoreServiceIntegrationIT` (Flyway `V6`, `/api/schemes/evaluate-guest`, `/api/transparency`, `/api/reports/error`, `/api/admin/error-reports`, `/api/tracker/{id}`, `/api/export/deadline/{id}.ics`, `/api/household`) -> **BUILD SUCCESS** (`01:01 min`, exit code `0`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **23 passed, 1 warning in 11.81s** (verified `course_level="undergraduate"` without false `graduate`, Hinglish/regional numeral extraction, contradiction detector, citation filtering, and security checks).
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; compiled **12 static routes** (`/` `76.3 kB`, `/schemes` `5.67 kB`, `/how-we-decided` `5.64 kB`, `/intermediary` `4.83 kB`, etc.).
- **Ingestion & Evaluation Harness:**
  - `scripts/ingest_all.py`: **89 PDFs -> 89 chunks indexed** in `pgvector` with zero mojibake across all 88 active schemes and chunks.
  - `scripts/run_eval.py`: Run `06cfd492-68b5-485f-87be-5dbf3ab0dbe8` -> `total_questions: 25`, `retrieval_top5_recall: 1.0`, `eligibility_accuracy: 1.0`, `language_detection_accuracy: 1.0`.
- **Live Stack E2E Verification (`:3000`, `:8080`, `:8000`):**
  - Health & catalog: `88` seeded schemes, `89` chunks, `35` offices, `36` States & UTs, all SSR routes (`/` `/schemes` `/offices` `/how-we-decided` `/intermediary` `/login`) `200 OK`, zero `???` across all 88 DB schemes.
  - College student guest audit (`/api/chat/guest`): `course_level="undergraduate"` (no `education_level="graduate"`), `ayushman-bharat-pmjay=NEED_INFO`, `pm-vidyalaxmi=NEED_INFO`, zero partial `ELIGIBLE` items, top-5 `NEED_INFO` scholarship intent ranking, profile contradiction warning detected (`STUDENT_EDUCATION_AMBIGUITY`), EN/HI/OR/Hinglish UTF-8 extraction passed, Guest What-If `nearMisses` verified (`Missed by ₹15,000 above income ceiling`), `/api/reports/error` -> `/api/admin/error-reports`, `.ics` export, and single/combined Checklist PDF exports all passed (`ALL E2E LIVE CHECKS PASSED!`).

## 17. WCAG 2.2 Light/Dark Theme, Navbar Overhaul & Civic-Tech Novelty Suite Verification (2026-12-10)
- **Core Service (`mvn verify`):** `79` unit tests (`ChecklistPdfServiceTest` +1 -> `3` testing `.gov.in` verification & multilingual PDF export) + `1` Testcontainers `CoreServiceIntegrationIT` (`V7__tracker_statuses_and_polish.sql`, `PREPARING_DOCS` tracker upsert, `/api/transparency`) -> **BUILD SUCCESS** (`59.447 s`, exit code `0`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **23 passed, 1 warning in 15.80s**.
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; compiled **12 static routes** (`/` `78.9 kB`, `/schemes` `5.73 kB`, `/how-we-decided` `5.67 kB`, `/intermediary` `4.85 kB`) with WCAG 2.2 CSS variable system, `ThemeContext`, `Quick Form`, `RuleLedgerModal`, and upgraded `SavedShortlistDrawer`.
- **Live Stack E2E & UI/SSR Audit (`:3000`, `:8080`, `:8000`):**
  - SSR HTML verification (`http://localhost:3000/`): confirmed `sahayai-theme` / `sahayai-font-scale` bootstrap script, `theme-toggle-btn`, `font-scale-controls`, `22 Scheduled + EN` (`23`) label, shortened placeholder, `quick-form-toggle-btn`, `recently-audited-sources` (`pm-vidyalaxmi.pdf`, `pmay-urban.pdf`, `nsp-post-matric.pdf`, `pm-kisan.pdf`), `inspect-rule-ledger-btn`, top-navbar without `CSC Mode`, and all secondary routes `200 OK`.
  - Strict 3-valued student check, `/api/schemes/{id}/citations`, multilingual `POST /api/export/checklist` (`lang: "hi"`, `.gov.in/.nic.in` verification tag, `2 / 4 Ready (50%)`, zero `????`), V7 tracker lifecycle (`SAVED` -> `PREPARING_DOCS` -> `UNDER_REVIEW` -> `APPROVED`), and multilingual/near-miss checks all passed (`ALL COMPREHENSIVE UPGRADE CHECKS PASSED!`).


## 18. Frontend Functionality, Dark-Mode Polish & Central/Odisha Catalog Expansion (2026-12-12)
- **Core Service (`mvn verify`):** `80` unit tests (`RuleEngineTest`: `58` tests including `expandedCentralAndOdishaRulesEvaluateDeterministically`) + `1` Testcontainers `CoreServiceIntegrationIT` (`V8__expand_central_and_odisha_source_circulars.sql`, `/api/transparency` >= `96` schemes) -> **BUILD SUCCESS** (`58.866 s`, exit code `0`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **23 passed, 1 warning in 19.68s**.
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; production build succeeded across **12 static routes** (`/` `81.1 kB`, `/schemes` `5.73 kB`, `/how-we-decided` `5.67 kB`, `/intermediary` `4.85 kB`) with `CategorySchemesDrawer`, 6-field `Quick Form`, `Featured Flagship Schemes` strip, `Print Citizen Kit`, and dark-mode contrast fixes.
- **Ingestion & Evaluation Harness:**
  - `scripts/ingest_all.py`: **97 PDFs -> 97 chunks indexed** in `pgvector` with zero mojibake across all 96 seeded schemes.
  - `scripts/run_eval.py`: Run `00395d54-7fd0-4a1c-b877-14e7219fe942` -> `total_questions: 25`, `retrieval_top5_recall: 1.0`, `eligibility_accuracy: 1.0`, `language_detection_accuracy: 1.0`.
- **Live Stack E2E Verification (`:3000`, `:8080`, `:8000`):**
  - `/api/health`: `UP` (`schemesSeeded: 96`, `chunksIndexed: 97`, `officesSeeded: 35`); `/health`: `UP` (`chunks_indexed: 97`); `/api/transparency`: `totalSchemes: 96`, `totalChunksIndexed: 97`.
  - Catalog & filters: all `96` schemes verified mojibake-free (`????` count = `0`), including all 8 new Central/Odisha slugs and category filter queries across 6 core categories.
  - Deterministic rules & conflicts: Odisha farmer evaluation returned `13` eligible schemes (`kalia-odisha`, `pm-kisan`, `shree-anna-abhiyan-odisha`, `pmsby`, `pmjjby`, `niramaya-odisha`, etc.) with `KALIA` / `PM-KISAN` mutual-exclusion conflict surfaced; `Maharashtra` farmer returned `kalia-odisha=NOT_ELIGIBLE`; Odisha student never placed `ayushman-bharat-pmjay` in `ELIGIBLE` and every `ELIGIBLE` item satisfied `status == TRUE`.
  - Citizen Kit PDF export (`25,491` bytes `%PDF-`), Odia guest chat (`/api/chat/guest`, zero `????`), and frontend SSR HTML + dark-mode CSS (`#0b1120`, `#334155`, `featured-schemes-strip`, `Audited ✓`, `Languages (22+EN)`) all verified cleanly (`ALL LIVE E2E CHECKS PASSED!`).


## 19. Simplify & Declutter Frontend + Complete Remaining Audit Tasks (2026-12-12)
- **Frontend (`npm run lint && npm run build`):** **No ESLint warnings or errors**; production build succeeded cleanly across **12 static routes** (`/` `79.6 kB`, `/profile` `7.96 kB`, `/schemes` `6.02 kB`, `/how-we-decided` `5.67 kB`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **23 passed, 1 warning in 18.79s**.
- **Core Service (`mvn verify`):** `80` Surefire unit tests + `1` Testcontainers `CoreServiceIntegrationIT` -> **BUILD SUCCESS** (`51.297 s`, exit code `0`).
- **Live Localhost E2E & Simplified SSR Audit (`:3000`, `:8080`, `:8000`):**
  - `/api/health` (`schemesSeeded: 96`, `chunksIndexed: 97`) and `/health` (`UP`, `chunks_indexed: 97`) healthy.
  - Verified `http://localhost:3000/` SSR HTML contains `landing-summary-bar`, `browse-categories-btn` (`Browse 12 Categories`), `inspect-rule-ledger-btn`, `quick-form-toggle-btn` (`Prefer a guided form? Open Quick Form`), `3` concise starter chips (Student, Farmer, Woman/Family), and NO `featured-schemes-strip`, `quick-explore-grid`, `recently-audited-sources`, or header `font-scale-controls`.
  - Verified `/profile` settings panel (`font-scale-controls`, `workspace-csc-toggle`, `clear-local-data-btn`, `/offices`), `/schemes`, `/how-we-decided` (`DPDP Act 2023`), `/offices`, strict 3-valued student check (`ayushman-bharat-pmjay` not in `ELIGIBLE`), Hindi UTF-8 guest chat (`social_category: SC`), and Checklist PDF export (`%PDF-`).


## 20. Final UI/UX & Accessibility Polish Verification (2026-12-12)
- **Core Service (`mvn verify`):** `80` Surefire unit tests + `1` Testcontainers `CoreServiceIntegrationIT` -> **BUILD SUCCESS** (`49.515 s`, exit code `0`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **23 passed, 1 warning in 16.01s**.
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; production build succeeded cleanly across **12 static routes** (`/` `80.3 kB`, `/profile` `8.12 kB`, `/schemes` `6.02 kB`).
- **Live Localhost E2E & UI/Accessibility Audit (`:3000`, `:8080`, `:8000`):**
  - `/api/health` (`96` schemes, `97` chunks) and `/health` (`UP`, `chunks_indexed: 97`) healthy.
  - Verified SSR HTML + built CSS/JS bundles on `http://localhost:3000/`: `#34d399` `focus-visible` ring styling, `#cbd5e1` dark placeholder contrast, `#10B981` active button token, `search-bar-form` `focus-within:ring-2`, `Switch to Dark Theme` aria/tooltip, Guest Mode `navbar-auth-btn` (`Sign In`), `starter-chips-row` `md:grid-cols-3` with all 3 concise starter chips, deduplicated footer (`36 States & UTs · 96 Schemes · 23 Languages · 97 Audited PDFs` & `Privacy-first DPDP Guest Mode`, zero repeat), `Guided 5-Field Quick Form`, and slide-over drawer triggers (`browse-categories-check-btn` & `rule-ledger-check-eligibility-btn` with `"Check My Eligibility"`).
  - Live student chat extraction, 5-field deterministic guest evaluation (strict 3-valued check excluding `ayushman-bharat-pmjay`), and `%PDF-` checklist export all passed (`ALL FINAL UI/UX POLISH & LIVE E2E CHECKS PASSED!`).


## 21. Interactive Results View, What-If Simulator & Multi-Turn Refinement (2026-12-12)
- **Core Service (`mvn verify`):** `80` Surefire unit tests + `1` Testcontainers `CoreServiceIntegrationIT` -> **BUILD SUCCESS** (`58.260 s`, exit code `0`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **23 passed, 1 warning in 15.36s**.
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; production build succeeded across **12 static routes** (`/` `80.9 kB`, `/profile` `8.12 kB`, `/schemes` `6.02 kB`).
- **Live Localhost E2E & Multi-Turn Verification (`:3000`, `:8080`, `:8000`):**
  - Verified built bundle markers (`tab-all-`, `tab-eligible-`, `tab-need-info-`, `tab-not-eligible-`, `TRUE ✅`, `FALSE ❌`, `UNKNOWN ⚠️`, `active-inspect-rule-ledger-btn`, `view-rule-proof-`, `whatif-education-select`).
  - Verified multi-turn guest chat (`Turn 1`: `< 5 lakhs` -> `499999`, `occupation: student`, zero `(Docs: )`, `ayushman-bharat-pmjay` never in `ELIGIBLE`; `Turn 2`: Maharashtra + SC merge retaining `occupation: student`), `education_level: graduate` evaluation (`>= 10` eligible for Odisha farmer, cash > `0`), and Hindi Checklist PDF export (`%PDF-`).


## 22. Final Release Completion, Hardening & Docs Sync Verification (2026-12-12)
- **Compose Validation:** `docker compose --env-file .env.example config -q` & `docker compose -f infra/docker-compose.prod.yml --env-file .env.example config -q` -> **exited 0**.
- **Core Service (`mvn verify`):** `80` Surefire unit tests + `1` Testcontainers `CoreServiceIntegrationIT` -> **BUILD SUCCESS** (`51.339 s`, exit code `0`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **23 passed, 1 warning in 11.38s**.
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; production build succeeded cleanly across **12 static routes** (`/` `80.9 kB`, `/profile` `8.12 kB`, `/schemes` `6.02 kB`).
- **Evaluation Harness (`ai-service/scripts/run_eval.py`):** Run `f72203a5-7fc4-4a8b-80a3-d53374615e2d` -> `total_questions: 25`, `retrieval_top5_recall: 1.0`, `eligibility_accuracy: 1.0`, `language_detection_accuracy: 1.0`.
- **Live Release E2E Verification (`:3000`, `:8080`, `:8000`):** Verified `/actuator/health` (`UP`), `/api/health` (`96` schemes, `97` chunks, `35` offices), `/v3/api-docs` & `/openapi.json`, `/health` (`UP`, `97` chunks), frontend bundle (`iti_diploma`, deduplicated footer copy), `"College student"` (`course_level=undergraduate`, no `graduate` assumption, `< 5 lakhs` -> `499999`, zero `NOT_ELIGIBLE` source leakage, `ayushman-bharat-pmjay` excluded from `ELIGIBLE`), `iti_diploma` What-If guest evaluation (`96` schemes), `%PDF-` checklist export, and authenticated citizen chat + `/api/feedback` (`201`) -> `ALL RELEASE E2E VERIFICATIONS PASSED!`.

## 23. Systematic State-by-State Scheme Ingestion & Results Guide Verification (2026-12-12)
- **Core Service (`mvn verify`):** `81` Surefire unit tests (`RuleEngineTest`: `59` including `allStatesAndFriendlyRuleTracesEvaluateCleanly`) + `1` Testcontainers `CoreServiceIntegrationIT` (`totalSchemes >= 135`, `stateCoverage = 36`) -> **BUILD SUCCESS** (`50.770 s`, exit code `0`).
- **AI Service (`ruff check .` & `pytest -v`):** **All checks passed!**; **23 passed, 1 warning in 17.03s**.
- **Frontend (`npm run lint && npm run build`):** Zero ESLint warnings/errors; production build succeeded cleanly across **12 static routes** (`/` `83.3 kB`, `/schemes` `6.44 kB`, `/profile` `8.12 kB`).
- **Ingestion & Evaluation Harness:**
  - `ai-service/scripts/ingest_all.py`: **136 PDFs -> 136 chunks indexed** cleanly in `pgvector` with zero mojibake.
  - `ai-service/scripts/run_eval.py`: Run `613c479e-0c0e-4d55-b1c4-482f839e9e20` -> `total_questions: 25`, `retrieval_top5_recall: 1.0`, `eligibility_accuracy: 1.0`, `language_detection_accuracy: 1.0`.
- **Live Localhost Multi-State & UI E2E Verification (`:3000`, `:8080`, `:8000`):**
  - `/api/health`: `UP` (`schemesSeeded: 135`, `chunksIndexed: 136`, `officesSeeded: 35`); `/api/transparency`: `totalSchemes: 135`, `centralSchemes: 46`, `stateSpecificSchemes: 89`, `statesAndUtsCovered: 36` (`min stateSchemes: 2`, `max: 19`).
  - Tamil Nadu female UG student check: `pudhumai-penn-tn=ELIGIBLE` with clean rule trace (`['State Domicile: Tamil Nadu', 'Occupation: Student', 'Gender: Female', 'Age: 20 (within [17, 25])']`, zero `∈`/`∉`), plus multi-state evaluations verified across `Kerala` (`life-mission-kerala`, `karunya-arogya-kerala`), `Bihar` (`kanya-utthan-bihar`), `Assam` (`svayem-assam`), `Odisha`, and `Delhi` (`jai-bhim-mukhyamantri-pratibha-delhi`).
  - Checklist PDF (`24,136` bytes `%PDF-`), `.ics` export (`BEGIN:VCALENDAR`), and SSR checks across `/`, `/schemes`, `/offices`, `/how-we-decided`, `/intermediary` (`200 OK`, zero `?????`) all passed (`ALL LIVE MULTI-STATE, PDF, ICS & UI E2E CHECKS PASSED!`).
