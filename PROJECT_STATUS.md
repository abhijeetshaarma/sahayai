# SahayAI — Project Status

**Last Updated:** 2026-12-08  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Document Readiness Checklist Tracker, Side-by-Side Scheme Comparison Matrix & Full Production Verification Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector:** `localhost:5433` (`sahayai-db`: `V1`–`V4` migrations, 77 schemes across Central + 28 States + 8 UTs with backfilled `documents_required`/`apply_url`/`source_url`, 77 rules, 78 UTF-8 chunks, 35 Pan-India offices, 23 registered languages)
- **Redis 7:** `localhost:6380` (`sahayai-redis`: active rate limiting + versioned scheme/eval/chat caches)

## Latest Milestone: Document Readiness Checklist, Scheme Comparison Matrix & Production Verification (`feat/document-readiness-and-scheme-comparison`)
1. **Interactive Document Readiness Score & Checklist PDF Export (`core-service` + `frontend`):**
   - Fixed `SchemeSeedLoader` (`@JsonProperty` / `@JsonAlias` for `documents_required`, `apply_url`, `source_url`) and idempotently backfilled all **77 schemes** in PostgreSQL with full required documents, application URLs, and official source links.
   - Built [documents.ts](file:///D:/Projects/SahayAI/frontend/src/lib/documents.ts) and [DocumentReadinessWidget.tsx](file:///D:/Projects/SahayAI/frontend/src/components/DocumentReadinessWidget.tsx) with cross-page `localStorage` persistence, normalized alias matching, live readiness badge (`X / Y Docs Ready · Z%` or `Ready to Apply ✅`), missing-document highlights, and `RuleProofDrawer` integration.
   - Enhanced [`ChecklistPdfService`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/export/ChecklistPdfService.java) and [`ExportController`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/export/ExportController.java) with `?checkedDocs=` readiness tracking (`[READY]` / `[MISSING]` & readiness percentage), `₹` -> `Rs.` WinAnsi sanitization (zero `????`), and public `POST /api/export/checklist` combined multi-scheme export (`SecurityConfig`).
2. **Side-by-Side Scheme Comparison Matrix (`frontend` + `core-service`):**
   - Exposed `deadline` on [`EvaluationResult`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/EvaluationResult.java) and built [SchemeComparisonModal.tsx](file:///D:/Projects/SahayAI/frontend/src/components/SchemeComparisonModal.tsx) with sticky bottom Comparison Tray (`Compare` toggles across `/` chat results and `/schemes`, max 3 schemes, `Remove`, `Clear Selection`, responsive matrix comparing eligibility & rule checks, level & state, benefit estimate, documents & readiness, deadlines & links, and `Download Combined Checklist PDF`).
3. **Verification:** Passed `core-service` `mvn verify` (`75` unit + `1` IT), `ai-service` `ruff` + `pytest` (`22/22`), `frontend` `lint` + `build` (`10` routes), admin eval run `75e1d3f4-6540-4173-ba27-e3a12b7516c2` (`25/25`: `1.0` across all metrics), and full live E2E verification (`:3000`, `:8080`, `:8000`).
