# SahayAI — Project Status

**Last Updated:** 2026-12-06  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Pan-India (28 States + 8 UTs, 77 Schemes) & All 22 Scheduled Languages Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector:** `localhost:5433` (`sahayai-db`: `V1`–`V4` migrations, 77 schemes across Central + 28 States + 8 UTs, 77 rules, 78 UTF-8 chunks, 35 Pan-India offices, 23 registered languages)
- **Redis 7:** `localhost:6380` (`sahayai-redis`: active rate limiting + versioned scheme/eval/chat caches)

## Pan-India & 22 Eighth Schedule Languages Expansion (`feat/pan-india-22-languages`)
1. **All 22 Scheduled Languages + English (`23` total):** Canonical registries in `V4__22_languages_and_pan_india.sql`, `LanguageRegistry.java`, `ai-service/app/core/languages.py`, and `frontend/src/lib/languages.ts`; multi-script Unicode + Marathi lexical detection (`language.py`), 12-script numeral normalization + localized templates (`provider.py`), 23-locale `/speech/capabilities`, and searchable 22+ language selector in `Navbar.tsx` + `/register`.
2. **Pan-India Coverage (`77` schemes, `35` offices):** Expanded `schemes_seed.json`, `raw_pdfs/` (`78` PDFs ingested into `pgvector`), `docs/data-sources.md`, and `offices_seed.json` across Central + all **28 States + 8 Union Territories**, with `IndiaStateRegistry` state normalization and State/UT filters on `/schemes`, `/offices`, and `/profile`.
3. **Verification:** Passed `core-service` `mvn verify` (`70` unit + `1` IT), `ai-service` `ruff` + `pytest` (`22/22`), `frontend` `lint` + `build`, `run_eval.py` (`0de79ca1-9275-430b-b410-57576c0e5a17`: `25/25` `1.0` across all metrics), and live E2E verification across `ta`, `mr`, `bn`, `te`, `hi`, `or`, `en`.
