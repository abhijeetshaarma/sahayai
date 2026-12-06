# SahayAI — Project Status

**Last Updated:** 2026-12-06  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Post-Fix Regression Sweep, Evaluation Harness & Production Deployment Prep Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector:** `localhost:5433` (`sahayai-db`: `V1__init.sql` + `V2__offices_and_reminders.sql` + `V3__update_housing_rules.sql`, 36 schemes, 36 rules, 37 UTF-8 chunks, 15 Odisha offices)
- **Redis 7:** `localhost:6380` (`sahayai-redis`)

## Post-Fix Regression, Evaluation & Production Prep (`chore/regression-eval-and-deploy-prep`)
1. **Production Deployment Hardening:** Completed environment wiring across `.env.example` (`CORS_ALLOWED_ORIGINS`, `DOMAIN`), `infra/docker-compose.prod.yml` (`core-service` Redis/admin/CORS/reminder env vars, `ai-service` `EMBEDDING_MODEL`/`SPEECH_*`, Redis `depends_on`, Python `urllib.request` healthcheck), `infra/deploy.sh` (`.env` guard, `compose config -q` validation, `/api/health` readiness loop, first-deploy ingestion hint), and `docs/deployment.md`; validated both `docker-compose.yml` and `infra/docker-compose.prod.yml` with `docker compose config -q`.
2. **Regression Sweep & Fresh Eval Run:** Re-verified `core-service` (`mvn verify`: `66` unit + `1` Testcontainers IT), `ai-service` (`ruff check .` + `pytest -v` `15/15`), `frontend` (`npm run lint && npm run build`), ran `ai-service/scripts/run_eval.py` (`eval_runs` id `13532787-efaf-419b-bcfa-c8e27e00e610`: `15/15` across top-5 retrieval, eligibility accuracy, and language detection), and passed full live E2E verification across `:3000`, `:8080`, and `:8000`.

## Bugfix & UX Polish Summary (`fix/ux-utf8-eligibility-polish`)
1. **Markdown Rendering:** Assistant responses render cleanly via `react-markdown` + `remark-gfm` (zero raw `**` symbols).
2. **UTF-8 Mojibake Fix:** Regenerated all 36 PDFs with `Nirmala.ttc` Indic font support, normalized PDF non-breaking spaces/hyphens in `clean.py`, enforced UTF-8 across psycopg/FastAPI/Spring `RestTemplate`, and re-ingested all 37 PDFs (`0` mojibake rows).
3. **Citation & Formatting Cleanup:** Omitted empty `(Docs: )`, removed duplicate `**Grounded Official References:**` text block, and filtered RAG citations to `ELIGIBLE` / `NEED_INFO` schemes only.
4. **Income Extraction & Humanized Pills:** Strict upper-bound phrases (`"less than 5 lakhs"`, `"under ₹5,00,000"`) extract as `499999` and render as `Income: < ₹5,00,000` alongside humanized profile pills.
5. **PMAY-U / PMAY-G Rules & Interactive Chat Polish:** Added `residence_type` & `owns_pucca_house` in `ProfileFieldRegistry` and `V3__update_housing_rules.sql` so unconfirmed housing criteria evaluate to `NEED_INFO`; added collapsible hero banner, interactive `Eligible`/`Need Info`/`Not Eligible` tabs, and clickable follow-up quick-reply card in `frontend`.
