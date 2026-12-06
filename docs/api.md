# SahayAI API Reference

## Core Service (`http://localhost:8080`)
Interactive OpenAPI / Swagger UI is available at `/swagger-ui.html`.

### Public & Auth Endpoints
- `GET /api/health` — Database, Redis, AI Service readiness, and seeded/indexed counts
- `POST /api/auth/register` — Register a `CITIZEN` user (`email`, `password`, `preferredLang`)
- `POST /api/auth/login` — Authenticate and receive JWT access + refresh tokens
- `POST /api/auth/refresh` — Exchange refresh token for new token pair
- `GET /api/auth/me` — Current authenticated user summary
- `GET /api/schemes` — Paginated scheme catalog with optional `?category=&level=&state=&page=&size=`
- `GET /api/schemes/{id}` — Full scheme details & rules
- `GET /api/offices` — Nearest CSC / government office finder (`?district=&state=&office_type=&category=&lat=&lng=` with Haversine distance sorting)
- `GET /api/export/checklist/{schemeId}` — Download Document Checklist PDF
- `GET /api/webhooks/messaging` — Meta WhatsApp Cloud API verification challenge (`hub.mode`, `hub.verify_token`, `hub.challenge`)
- `POST /api/webhooks/messaging` — Incoming WhatsApp / SMS webhook (`application/json` or Twilio `application/x-www-form-urlencoded`)

### Citizen Endpoints (Bearer JWT Required)
- `GET /api/profile` — Retrieve citizen's 13-field profile JSON (`age`, `gender`, `occupation`, `land_acres`, `annual_income`, `social_category`, `state`, `district`, `disability`, `marital_status`, `education_level`, `residence_type`, `owns_pucca_house`)
- `PUT /api/profile` — Validate and replace citizen's profile
- `POST /api/schemes/evaluate` — Run deterministic Kleene 3-valued evaluation + next-question selection
- `POST /api/chat` — Send multilingual (`en`/`hi`/`or`) message through 8-step RAG + rule engine pipeline
- `GET /api/chat/conversations` — List user's conversations
- `GET /api/chat/conversations/{id}/messages` — List messages & citations for a conversation
- `POST /api/feedback` — Submit thumbs up/down (`helpful`) feedback for an assistant message
- `POST /api/reminders` — Schedule a deadline email reminder (`schemeId`, `email`, `remindBeforeDays`)
- `GET /api/reminders` — List citizen's scheduled/sent/cancelled reminders
- `DELETE /api/reminders/{id}` — Cancel a pending reminder

### Admin Endpoints (`ROLE_ADMIN` Required)
- `POST /api/admin/schemes` — Create scheme + optional eligibility rule (validated)
- `PUT /api/admin/schemes/{id}` — Update scheme metadata
- `PUT /api/admin/schemes/{id}/rule` — Validate and update scheme eligibility rule JSON
- `DELETE /api/admin/schemes/{id}` — Delete scheme
- `POST /api/admin/schemes/{id}/upload-pdf` — Upload scheme PDF and trigger `ai-service` ingestion
- `POST /api/admin/reindex` — Trigger full `data/raw_pdfs` re-indexing
- `GET /api/admin/ingestion-jobs` — Inspect ingestion job statuses
- `POST /api/admin/eval/run` — Trigger RAG + eligibility evaluation run
- `GET /api/admin/eval-runs` — View historical evaluation metrics

### Internal Service Endpoints (`X-Internal-API-Key` Required)
- `POST /internal/eligibility/evaluate` — Evaluate all active schemes for a profile and return `nextQuestion`

## AI Service (`http://localhost:8000`)
- `GET /health` — Service, `pgvector` DB health, `chunks_indexed`, `embedding_model`, `llm_provider`, `speech_provider`
- `GET /speech/capabilities` — Speech STT/TTS mode & supported locales (`en-IN`, `hi-IN`, `or-IN`)
- `POST /speech/transcribe` — Speech-to-text endpoint (browser fallback or cloud/Bhashini REST)
- `POST /speech/synthesize` — Text-to-speech endpoint (browser fallback or cloud/Bhashini REST)
- `POST /ingest` — Queue background PDF ingestion (`X-Internal-API-Key`)
- `POST /ingest/reindex-all` — Queue ingestion for all PDFs (`X-Internal-API-Key`)
- `POST /retrieve` — Hybrid `pgvector` + `tsvector` RRF search
- `POST /chat` — 8-step language detection, profile extraction, core-service rule evaluation, and grounded citation synthesis (`X-Internal-API-Key`)
- `POST /eval/run` — Execute `data/eval_questions.json` and persist metrics in `eval_runs` (`X-Internal-API-Key`)
