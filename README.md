# SahayAI

[![CI](https://github.com/abhijeetshaarma/sahayai/actions/workflows/ci.yml/badge.svg)](https://github.com/abhijeetshaarma/sahayai/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**SahayAI** is a Pan-India, 23-language (English + all 22 Eighth Schedule Indian languages) government welfare scheme discovery assistant combining **hybrid multilingual RAG** with a **deterministic Kleene three-valued rule engine**.

> **Core Principle:** *AI extracts facts, official rules decide eligibility, and citizens confirm every detail.* The LLM never decides or invents eligibility verdicts.

## Key Features

- **23 Languages (English + All 22 Eighth Schedule Languages):** Unicode script detection across Devanagari, Bengali–Assamese, Gurmukhi, Gujarati, Odia, Tamil, Telugu, Kannada, Malayalam, Ol Chiki, Meitei Mayek, and Perso-Arabic blocks, a single unified `Language (23)` selector, localized starter prompts, and Web Speech API BCP-47 voice support with honest per-language STT/TTS availability status (`/how-we-decided`).
- **Deterministic Kleene 3-Valued Rule Engine:** Implemented in Java 21 (`RuleNode`, `ConditionNode`, `AllNode`, `AnyNode`, `NotNode`) enforcing `TRUE` / `FALSE` / `UNKNOWN` $\rightarrow$ `ELIGIBLE` / `NOT_ELIGIBLE` / `NEED_INFO`, a strict invariant (`ELIGIBLE` requires all mandatory conditions to pass), information-gain **Next-Question Selector**, **Near-Miss Insights**, and **Unified Ranking** (`IntentClassifier`).
- **135 Curated Pan-India Schemes & 136 UTF-8 PDFs:** Covers Central schemes plus State/UT programs across all **28 Indian States and 8 Union Territories** (`36` jurisdictions) spanning farmers, students, women, senior citizens, health, housing, MSMEs, disability, widow support, and workers.
- **Hybrid Multilingual RAG:** PyMuPDF + Tesseract OCR (`eng`, `hin`, `ori`) ingestion pipeline, 300–500 word overlapping chunks, `intfloat/multilingual-e5-small` (`passage:` / `query:` prefixes), and PostgreSQL 16 `pgvector` (HNSW) + `tsvector` (GIN) Reciprocal Rank Fusion with verdict-tied citations.
- **Glass-Box Transparency, Benefit Stacker & Citizen Workspace:**
  - **WCAG 2.2 AA Light & Dark Theme** with `:focus-visible` emerald rings, calm landing UX (`Speak`, `State/UT`, text input, high-contrast `Find Schemes`, 3 single-row starter chips, inline 5-field `Quick Form`, and DPDP guest mode).
  - **Interactive Slide-Over Drawers:** `Browse 12 Categories`, `Inspect Rule Ledger` / `View Rule Proof` (condition trace + grounded PDF excerpts + `.gov.in` domain verification), `"What-If"` Profile Simulator (including `Family annual income` slider and `Education Level`), and `Shortlist` + **1-Click Citizen Kit PDF/Print Export**.
  - **Civic Utilities & Public Transparency:** Nearest CSC / Government Office finder (`/offices` with **35 Pan-India offices** and Haversine sorting), Deadline Email/Local Outbox Reminders + `.ics` calendar export, WhatsApp/SMS webhook (`/api/webhooks/messaging`), CSC/Intermediary desk (`/intermediary`), Application Tracker (`/api/tracker`), Household Evaluator (`/api/household`), Error Reporting (`Report Rule`), and Public Transparency Dashboard (`/how-we-decided`).
- **Security & Performance Hardening:** JWT access + refresh tokens, BCrypt, RBAC (`CITIZEN` / `ADMIN`), DPDP Privacy-First stateless Guest Mode (`/api/chat/guest`, `/api/schemes/evaluate-guest`), versioned Redis caching (`sahayai:catalog:version`), `RateLimitFilter`, security response headers, and `%PDF-` upload validation.

## Repository Structure

```text
sahayai/
├── .github/workflows/   # CI workflow (core-service mvn verify, ai-service ruff/pytest, frontend lint/build)
├── core-service/        # Java 21 + Spring Boot 3 (Auth, Flyway V1–V8, Rule Engine, Benefit Stacker, PDF Export)
├── ai-service/          # Python 3.12 + FastAPI (Ingestion, Hybrid RAG, Extraction, Speech, Eval)
├── frontend/            # Next.js 15 + TypeScript + Tailwind CSS (PWA, WCAG 2.2 Themes, Drawers)
├── infra/               # Production Docker Compose, Caddyfile, deploy.sh
├── data/                # 135 schemes in schemes_seed.json, 136 PDFs in raw_pdfs/, 35 offices, eval_questions.json
├── docs/                # architecture.md, rule-engine-spec.md, data-sources.md, api.md, setup.md, deployment.md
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
3. Run `core-service` (Spring Boot applies Flyway `V1`–`V8` and seeds `data/schemes_seed.json` & `data/offices_seed.json` in `dev` profile):
   ```bash
   cd core-service
   mvn spring-boot:run
   ```
4. Run `ai-service` and ingest all PDFs:
   ```bash
   cd ai-service
   python -m venv .venv
   # Windows: .venv\Scripts\activate | Linux/macOS: source .venv/bin/activate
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

> **Local Ports & Dev Bootstrap:** If ports `5432`/`6379` are occupied locally, set `DB_HOST_PORT=5433` and `REDIS_HOST_PORT=6380` in `.env`. Set `LLM_PROVIDER` and `LLM_API_KEY` in `.env` for live Gemini/Groq/OpenAI generation, or keep `LLM_PROVIDER=mock` for offline deterministic grounded synthesis.

## Documentation
- [Architecture Overview](docs/architecture.md)
- [Deterministic Rule Engine Specification](docs/rule-engine-spec.md)
- [Design Decisions](docs/decisions.md)
- [Official Scheme Data Sources (135 Schemes)](docs/data-sources.md)
- [Project Status](PROJECT_STATUS.md), [Development Checklist](DEVELOPMENT_CHECKLIST.md), [API Reference](docs/api.md), [Setup](docs/setup.md), [Deployment](docs/deployment.md), [Troubleshooting](docs/troubleshooting.md), and [Test Report](TEST_REPORT.md)
