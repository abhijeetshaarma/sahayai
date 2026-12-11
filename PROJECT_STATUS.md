# SahayAI — Project Status

**Last Updated:** 2026-12-12  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Frontend Functionality, Dark-Mode Polish & Central/Odisha Scheme Catalog Expansion Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/how-we-decided`, `/intermediary`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector (`sahayai-db`):** `localhost:5433` (`V1`–`V8` applied, **96 active schemes** across Central + 28 States + 8 UTs, 96 rules, **97 UTF-8 chunks**, 35 Pan-India offices, 23 registered languages)
- **Redis 7 (`sahayai-redis`):** `localhost:6380` (rate limiting + versioned scheme/eval/chat caches)

## Latest Milestone: Frontend Functionality, Dark-Mode Polish & Central/Odisha Catalog Expansion (`feat/dark-mode-polish-and-scheme-expansion`)
1. **Dark-Mode Layout Polish & Contrast (`globals.css`, `page.tsx`):**
   - Improved dark-mode borders (`#334155`), placeholder legibility (`#94a3b8`), high-contrast secondary controls (`Clear Local Data`, `Quick Form`, `Speak`), eliminated truncation/clipping on `Recently Audited Official Sources` (`Audited ✓` full-width list), cleanly formatted the `23 / Languages (22+EN)` tile, and aligned bottom cards symmetrically.
2. **Functional Category Drawer, 6-Field Quick Form, Featured Strip & Shortlist Print/PDF:**
   - Built [`CategorySchemesDrawer.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/CategorySchemesDrawer.tsx) wired to all 12 Life Stage category chips (`/api/schemes?category=...`, rule summary, document readiness, shortlist toggle, `Inspect Rule`, PDF checklist, and 1-click `Check My Eligibility`).
   - Upgraded `Quick Form` in [`page.tsx`](file:///D:/Projects/SahayAI/frontend/src/app/page.tsx) to **6 fields** (`Age`, `Gender`, `State / UT`, `Category`, `Annual Income`, `Occupation`), added **Featured Flagship Schemes Quick-Check Strip** (`PM-KISAN`, `PM-Vidyalaxmi`, `Ayushman Bharat PM-JAY`, `SUBHADRA`, `KALIA`, `PM Vishwakarma` with 1-click `Test Eligibility` -> [`RuleLedgerModal.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/RuleLedgerModal.tsx) `Test Full Eligibility`), and added `Print Citizen Kit` alongside `Download Citizen Kit (PDF)` in [`SavedShortlistDrawer.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/SavedShortlistDrawer.tsx).
3. **Central & Odisha Scheme Dataset Expansion (`data/`, `core-service/`):**
   - Expanded catalog from **88 to 96 schemes** (`pmsby`, `pmjjby`, `nfsa-onorc`, `kalia-odisha`, `shree-anna-abhiyan-odisha`, `mukhyamantri-bus-seva-odisha`, `aahaar-yojana-odisha`, `nirman-shramik-pucca-ghar-odisha`), enriched flagship rules/metadata (`min_age`, `max_age`, `allowed_states`, `allowed_categories`, `max_income`, `occupation_tags`, `official_source`, `source_circular`), generated **8 new UTF-8 PDFs** (`97` total ingested chunks), updated [`BenefitStackerService.java`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/BenefitStackerService.java) & [`documents.ts`](file:///D:/Projects/SahayAI/frontend/src/lib/documents.ts) overlap tracking, and added Flyway [`V8__expand_central_and_odisha_source_circulars.sql`](file:///D:/Projects/SahayAI/core-service/src/main/resources/db/migration/V8__expand_central_and_odisha_source_circulars.sql).
4. **Verification:** Passed `core-service` `mvn verify` (`80` unit + `1` IT), `ai-service` `ruff` + `pytest` (`23/23`), `frontend` `lint` + `build` (`12` static routes, `0` warnings), `ingest_all.py` (`97` PDFs -> `97` chunks), `run_eval.py` (`25/25`: `1.0` across all metrics), and full live E2E checks (`:3000`, `:8080`, `:8000`).
