# SahayAI — Project Status

**Last Updated:** 2026-12-06  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Multilingual Accuracy Audit, UX Polish & Full Verification Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector:** `localhost:5433` (`sahayai-db`: `V1__init.sql` + `V2__offices_and_reminders.sql` + `V3__update_housing_rules.sql`, 36 schemes, 36 rules, 37 UTF-8 chunks, 15 Odisha offices)
- **Redis 7:** `localhost:6380` (`sahayai-redis`)

## Multilingual Audit & Final Polish (`fix/multilingual-ux-and-final-polish`)
1. **Multilingual Fact Extraction (`ai-service`):** Normalized Devanagari (`०-९`) and Odia (`୦-୯`) numerals, added Indic social category phrases (`अनुसूचित जाति`, `ଅନୁସୂଚିତ ଜାତି`, etc.), Odisha district extraction (`Cuttack`, `Khordha`, `Puri`, etc.), `thousand`/`हजार`/`ହଜାର` income units, explicit disability/pucca-house negations (`No certified disability.` -> `false`), and `history`-aware short follow-up inference (`orchestrator.py`).
2. **Trilingual Chat UX (`frontend`):** Localized follow-up prompts, quick-reply chip labels and replies (`en`/`hi`/`or`), and chat workspace controls in `i18n.ts` and `page.tsx` so multi-turn replies stay in the active language.
3. **Verification:** Passed `core-service` `mvn verify` (`66` unit + `1` IT), `ai-service` `ruff` + `pytest` (`17/17`), `frontend` `lint` + `build`, fresh `run_eval.py` (`26e4a51a-d7e8-47fd-9010-cdef7519ea7c`, `15/15`), and live multi-turn EN/HI/OR E2E verification.
