# SahayAI — Project Status

**Last Updated:** 2026-12-06  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Final Audit, Docs Sync & Full Stack Verification Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector:** `localhost:5433` (`sahayai-db`: `V1__init.sql` + `V2__offices_and_reminders.sql` + `V3__update_housing_rules.sql`, 36 schemes, 36 rules, 37 UTF-8 chunks, 15 Odisha offices)
- **Redis 7:** `localhost:6380` (`sahayai-redis`: active rate limiting + versioned scheme/eval/chat caches)

## Performance, Caching & Security Hardening (`perf/security-hardening-and-polish`)
1. **Versioned Redis Caching (`core-service`):** Added `VersionedCacheService` using monotonic `sahayai:catalog:version` (auto-bumped on scheme/rule CRUD, PDF upload, and reindex) to cache `/api/schemes`, `RuleEngineService` evaluations, and `ChatService` responses keyed by catalog version, language (`en`/`hi`/`or`), and canonical SHA-256 profile/context hashes (`chat cold=9293ms` -> `warm=410ms`, `eval warm=16ms`).
2. **Security & Rate-Limit Hardening (`core-service` + `ai-service`):** Added auth brute-force rate limiting (`30 req/min` on `/api/auth/login` & `/api/auth/register`), `X-Forwarded-For` IP extraction, `X-RateLimit-*`/`Retry-After` headers, `%PDF-` magic-header & path-traversal upload validation, safe `500` exception handlers, `nosniff`/`DENY`/`Referrer-Policy` headers, constant-time `hmac.compare_digest` internal API key verification, `CORSMiddleware`, and `15MB` audio upload guard.
3. **Verification:** Passed `core-service` `mvn verify` (`68` unit + `1` IT), `ai-service` `ruff` + `pytest` (`19/19`), `frontend` `lint` + `build`, secret hygiene check, and live E2E + Redis + security verification.

## Multilingual Audit & Final Polish (`fix/multilingual-ux-and-final-polish`)
- Normalized Devanagari/Odia numerals, added Indic social category phrases, Odisha district extraction, strict/indic income units, disability/pucca-house negations, `history`-aware follow-up inference, and localized EN/HI/OR quick-reply chips.
