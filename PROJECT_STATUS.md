# SahayAI — Project Status

**Last Updated:** 2026-12-10  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Frontend Overhaul, WCAG 2.2 Light/Dark Theme System & Civic-Tech Novelty Suite Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/how-we-decided`, `/intermediary`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector (`sahayai-db`):** `localhost:5433` (`V1`–`V7` applied, **88 active schemes** across Central + 28 States + 8 UTs, 88 rules, **89 UTF-8 chunks**, 35 Pan-India offices, 23 registered languages)
- **Redis 7 (`sahayai-redis`):** `localhost:6380` (rate limiting + versioned scheme/eval/chat caches)

## Latest Milestone: WCAG 2.2 Theme System, Navbar/Card Overhaul & Novelty Suite (`feat/theme-navbar-novelty-suite`)
1. **WCAG 2.2 Light & Dark Theme System + Font Sizing (`A-`/`A+`):**
   - Created [`ThemeContext.tsx`](file:///D:/Projects/SahayAI/frontend/src/context/ThemeContext.tsx), semantic CSS variables (`--bg-canvas: #0B1120`, `--bg-surface: #111827`, `--border-subtle: #1E293B`, `--text-primary: #F1F5F9`, `--accent-emerald: #10B981` / `#059669`) in [`globals.css`](file:///D:/Projects/SahayAI/frontend/src/app/globals.css), and zero-flicker SSR init script in [`layout.tsx`](file:///D:/Projects/SahayAI/frontend/src/app/layout.tsx).
2. **Navbar Cleanup, Text Clipping, Contrast & Balanced Landing Cards:**
   - Removed duplicate `CSC Mode` from top navbar and redundant footer language pill; unified utility cluster (`Shortlist`, `A-`/`A+`, `Sun`/`Moon` theme toggle, single `Language (23)` selector `22 Scheduled + EN`, `Sign In`/`Out`) in [`Navbar.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/Navbar.tsx).
   - Shortened chat placeholder (`"Describe your age, state, income & occupation in any language..."`), improved `Find Schemes` contrast, balanced bottom landing cards (`items-stretch`), and added **Recently Audited Official Sources** (`pm-vidyalaxmi.pdf`, `pmay-urban.pdf`, `nsp-post-matric.pdf`, `pm-kisan.pdf`) in [`page.tsx`](file:///D:/Projects/SahayAI/frontend/src/app/page.tsx).
3. **Civic-Tech Novelty Suite & Citizen Kit PDF Upgrade:**
   - Added **"Quick Form"** 5-field inline selector (`Age`, `Gender`, `Category`, `Annual Income`, `Occupation` + `State / UT`), interactive [`RuleLedgerModal.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/RuleLedgerModal.tsx) (`Inspect Rule Ledger` & audited source drilldown), upgraded [`SavedShortlistDrawer.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/SavedShortlistDrawer.tsx) (separated Cash/Grants/Loan-Slider Interest Savings/Per-Family Health Limit buckets, overlap flags, `.gov.in` verified badges, **1-Click Citizen Kit Export**), Unicode font + `.gov.in` tags in [`ChecklistPdfService.java`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/export/ChecklistPdfService.java) & [`ExportController.java`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/export/ExportController.java), and [`V7__tracker_statuses_and_polish.sql`](file:///D:/Projects/SahayAI/core-service/src/main/resources/db/migration/V7__tracker_statuses_and_polish.sql) (`SAVED`, `PREPARING_DOCS`, `APPLIED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`).
4. **Verification:** Passed `core-service` `mvn verify` (`79` unit + `1` IT), `ai-service` `ruff` + `pytest` (`23/23`), `frontend` `lint` + `build` (`12` static routes, `0` warnings), and 9-step live E2E verification (`:3000`, `:8080`, `:8000`).
