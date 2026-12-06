# SahayAI

[![CI](https://github.com/abhijeetshaarma/sahayai/actions/workflows/ci.yml/badge.svg)](https://github.com/abhijeetshaarma/sahayai/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**SahayAI** is a Pan-India, 22-language (English + all 22 Eighth Schedule Indian languages) government scheme discovery assistant combining **Retrieval-Augmented Generation (RAG)** with a **deterministic Kleene three-valued rule-based eligibility engine**.

> **Core Principle:** The LLM extracts facts and explains official guidelines with citations—**the deterministic Java rule engine always decides eligibility**.

## Key Features

- **Multilingual Chat (English + All 22 Eighth Schedule Languages):** Automatic Unicode script detection across Devanagari, Bengali–Assamese, Gurmukhi, Gujarati, Odia, Tamil, Telugu, Kannada, Malayalam, Ol Chiki, Meitei Mayek, and Perso-Arabic blocks + searchable 22-language UI & Web Speech API BCP-47 voice support.
- **Deterministic Kleene 3-Valued Rule Engine:** Built in Java 21 using the **Composite & Strategy patterns** (`RuleNode`, `ConditionNode`, `AllNode`, `AnyNode`, `NotNode`) supporting `TRUE` / `FALSE` / `UNKNOWN` $\rightarrow$ `ELIGIBLE` / `NOT_ELIGIBLE` / `NEED_INFO`, with an information-gain **Next-Question Selector**.
- **Hybrid Multilingual RAG:** PyMuPDF + Tesseract OCR (`eng`, `hin`, `ori`) ingestion pipeline, 300–500 word overlapping chunks, `intfloat/multilingual-e5-small` (`passage:` / `query:` prefixes), and PostgreSQL `pgvector` (HNSW) + `tsvector` (GIN) Reciprocal Rank Fusion.
- **77 Curated Pan-India Schemes:** Central schemes plus State/UT schemes across all 28 Indian States and 8 Union Territories spanning farmers, students, women, senior citizens, health, housing, and small business.
- **Security & Performance Hardening:** JWT access + refresh tokens, BCrypt, `@PreAuthorize` (`CITIZEN` / `ADMIN`), `@ControllerAdvice` unified errors, Redis versioned caching (`sahayai:catalog:version`) and `RateLimitFilter`, security response headers, PDF `%PDF-` upload validation, scheme/rule CRUD with validator, checklist PDF export, feedback tracking, and evaluation runner.
- **Post-MVP Stretch Capabilities (`v1.0.0`):**
  - **Voice Input / Output:** Browser Web Speech API (`en-IN`, `hi-IN`, `or-IN` with graceful Odia fallback notice) plus pluggable `SpeechProvider` in `ai-service/app/speech/`.
  - **Nearest CSC / Government Office Finder (`/offices`):** `V2__offices_and_reminders.sql` + `data/offices_seed.json` (15 Odisha offices across 10 districts), Haversine distance sorting, interactive Leaflet + OpenStreetMap map, and Google Maps directions.
  - **Deadline Email Reminders:** `POST/GET/DELETE /api/reminders` + `@Scheduled` `ReminderDispatcher` supporting SMTP or local outbox simulation when `SMTP_HOST` is blank.
  - **WhatsApp / SMS Webhook Adapter:** `GET/POST /api/webhooks/messaging` supporting JSON and Twilio TwiML form payloads routed through the deterministic rule engine + RAG pipeline.
  - **PWA Offline Mode:** `manifest.json`, `/sw.js` service worker, offline status banner, and cached schemes/offices/profile views.

## Repository Structure

```text
sahayai/
├── .github/workflows/   # CI & deployment pipelines
├── core-service/        # Java 21 + Spring Boot 3 (Auth, Profiles, Rule Engine, Admin, PDF Export)
├── ai-service/          # Python 3.12 + FastAPI (Ingestion, Hybrid RAG, LLM Orchestration, Eval)
├── frontend/            # Next.js + Tailwind CSS (Multilingual UI, Chat, Schemes, Admin)
├── infra/               # Production compose, Caddyfile, deploy script
├── data/                # schemes_seed.json, raw_pdfs/, eval_questions.json
├── docs/                # architecture.md, decisions.md, data-sources.md
└── docker-compose.yml   # Local PostgreSQL 16 (pgvector) + Redis 7 + Services
```

## Quick Start (Local Development)

1. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL (`pgvector/pgvector:pg16`) and Redis (`redis:7`):
   ```bash
   docker compose up -d db redis
   ```
3. Run `core-service` (Spring Boot runs Flyway migrations and seeds `data/schemes_seed.json` in `dev` profile):
   ```bash
   cd core-service
   mvn spring-boot:run
   ```
4. Run `ai-service` and ingest scheme PDFs:
   ```bash
   cd ai-service
   python -m venv .venv
   # Activate venv, then:
   pip install -r requirements.txt
   python scripts/ingest_all.py
   uvicorn app.main:app --reload --port 8000
   ```
5. Run `frontend`:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

Open `http://localhost:3000` for the web UI, `http://localhost:8080/swagger-ui.html` for Core Service OpenAPI docs, and `http://localhost:8000/docs` for AI Service FastAPI docs.

> **Local Ports & Dev Bootstrap:** If ports `5432`/`6379` are occupied on your machine, set `DB_HOST_PORT=5433` and `REDIS_HOST_PORT=6380` in `.env`. In `dev` profile, `core-service` seeds `data/schemes_seed.json` and bootstraps a local admin account (`ADMIN_BOOTSTRAP_EMAIL` / `ADMIN_BOOTSTRAP_PASSWORD` from `.env`). Set `LLM_PROVIDER` and `LLM_API_KEY` in `.env` for live Gemini/Groq/OpenAI generation, or keep `LLM_PROVIDER=mock` for offline grounded synthesis.

## Documentation
- [Architecture Overview](docs/architecture.md)
- [Design Decisions](docs/decisions.md)
- [Official Scheme Data Sources](docs/data-sources.md)
- [Project Status](PROJECT_STATUS.md), [API Reference](docs/api.md), [Setup](docs/setup.md), [Deployment](docs/deployment.md), [Troubleshooting](docs/troubleshooting.md) & [Test Report](TEST_REPORT.md)
