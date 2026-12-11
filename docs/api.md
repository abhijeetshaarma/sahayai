# SahayAI API Reference

## Core Service (`http://localhost:8080`)
Interactive OpenAPI / Swagger UI is available at `/swagger-ui.html`.

### Public, Guest & Reference Endpoints
- `GET /actuator/health` & `GET /api/health` — Database, Redis, AI Service readiness, and seeded/indexed counts (`schemesSeeded=96`, `chunksIndexed=97`, `officesSeeded=35`)
- `POST /api/auth/register` / `/api/auth/login` / `/api/auth/refresh` / `GET /api/auth/me` — Citizen JWT authentication
- `GET /api/languages` & `GET /api/states` — Canonical 23-language metadata registry and all 36 Indian States & UTs
- `GET /api/schemes` — Paginated catalog (`?category=&level=&state=&urgency=&sortBy=slug|deadline&page=&size=`)
- `GET /api/schemes/{id}` & `GET /api/schemes/{id}/citations` — Scheme metadata, rule AST, and ingested `document_chunks`
- `POST /api/chat/guest` — Privacy-first stateless multilingual chat + deterministic eligibility + citations (no login required)
- `POST /api/schemes/evaluate-guest` — Stateless What-If profile evaluation returning `RuleCheckTrace`, `BenefitStackSummary`, `NearMissInsight`, and `profileWarnings`
- `GET /api/transparency` — Public transparency report (`disclaimer`, `privacyModel`, per-state coverage, honest 23-language STT/TTS table, `eval_runs`, circular log)
- `POST /api/reports/error` — Submit per-scheme rule accuracy error reports
- `GET /api/offices` — Nearest CSC / government office finder (`?district=&state=&office_type=&category=&lat=&lng=` with Haversine distance sorting)
- `GET /api/export/checklist/{schemeId}` & `POST /api/export/checklist` — Multilingual Citizen Kit Document Checklist PDF (`?checkedDocs=&lang=`)
- `GET /api/export/deadline/{schemeId}.ics` — Downloadable `.ics` calendar deadline reminder
- `GET/POST /api/webhooks/messaging` — Meta WhatsApp / Twilio SMS verification & messaging webhook

### Citizen Endpoints (Bearer JWT Required)
- `GET/PUT /api/profile` — Retrieve and validate citizen's 19-field profile
- `POST /api/schemes/evaluate` — Evaluate profile deterministically (`RuleCheckTrace` + `BenefitStackSummary` + `NextQuestion`)
- `POST /api/chat`, `GET /api/chat/conversations`, `GET /api/chat/conversations/{id}/messages` — Persistent multilingual chat history
- `GET/POST/PUT/DELETE /api/shortlist` — Server-synced citizen scheme shortlist
- `PUT/GET /api/tracker/{schemeId}` — Track application stages (`SAVED`, `PREPARING_DOCS`, `APPLIED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`)
- `GET/POST/DELETE /api/household` & `POST /api/household/{id}/evaluate` — Multi-member family evaluation
- `POST /api/feedback`, `POST/GET/DELETE /api/reminders` — Response feedback and email/local-outbox reminders

### Admin Endpoints (`ROLE_ADMIN` Required)
- `POST/PUT/DELETE /api/admin/schemes/**`, `POST /api/admin/schemes/{id}/upload-pdf`, `POST /api/admin/reindex`, `GET /api/admin/ingestion-jobs`, `POST /api/admin/eval/run`, `GET /api/admin/eval-runs`, `GET /api/admin/error-reports`

### Internal Service Endpoints (`X-Internal-API-Key` Required)
- `POST /internal/eligibility/evaluate` — Deterministic Kleene rule evaluation across all active schemes + `nextQuestion` + `BenefitStackSummary` + `NearMissInsight`

## AI Service (`http://localhost:8000`)
Interactive OpenAPI docs available at `/docs`.
- `GET /health` — Service, `pgvector` DB status, `chunks_indexed`, `embedding_model`, `llm_provider`, `speech_provider`
- `GET /languages` & `GET /speech/capabilities` — Supported 23-language metadata and honest STT/TTS status
- `POST /speech/transcribe` & `POST /speech/synthesize` — Speech-to-text / text-to-speech endpoints
- `POST /ingest` & `POST /ingest/reindex-all` — PDF extraction + embedding ingestion (`X-Internal-API-Key`)
- `POST /retrieve`, `POST /chat`, `POST /eval/run` — Hybrid RAG retrieval, 8-step orchestrator, and automated evaluation (`X-Internal-API-Key`)
