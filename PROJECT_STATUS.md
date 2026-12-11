# SahayAI — Project Status

**Last Updated:** 2026-12-12  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Final UI/UX & Accessibility Polish Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/how-we-decided`, `/intermediary`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector (`sahayai-db`):** `localhost:5433` (`V1`–`V8` applied, **96 active schemes** across Central + 28 States + 8 UTs, 96 rules, **97 UTF-8 chunks**, 35 Pan-India offices, 23 registered languages)
- **Redis 7 (`sahayai-redis`):** `localhost:6380` (rate limiting + versioned scheme/eval/chat caches)

## Latest Milestone: Final UI/UX & Accessibility Polish (`polish/final-ui-ux-accessibility`)
1. **WCAG 2.2 AA Contrast, Focus-Visible Rings & Search Bar Dividers (`globals.css`, `page.tsx`, `Navbar.tsx`):**
   - Brightened dark-mode placeholder contrast (`#cbd5e1`), styled disabled `Find Schemes` (`dark:border-slate-700 dark:text-slate-300`) and active `#10B981` + `#020617` dark emerald submit contrast, added `focus-visible:ring-2 focus-visible:ring-emerald-400` rings across interactive controls, added vertical dividers and `focus-within:ring-2 focus-within:ring-emerald-400/70` around `search-bar-form`, and updated theme toggle labels/tooltips (`Switch to Light Theme` / `Switch to Dark Theme`).
2. **3-Column Starter Row, Deduplicated Footer & Auth State Sync (`page.tsx`, `i18n.ts`, `AuthContext.tsx`):**
   - Aligned starter chips into a single `grid-cols-1 md:grid-cols-3` row (`Student · ₹1.5L family income`, `Odisha farmer · 2 acres, ₹1.2L income`, `Woman, 32 · Maharashtra, ₹1.8L income`).
   - Removed duplicate footer text, setting **Line 1** to `36 States & UTs · 96 Schemes · 23 Languages · 97 Audited PDFs` and **Line 2** to `Privacy-first DPDP Guest Mode`.
   - Synced [`AuthContext.tsx`](file:///D:/Projects/SahayAI/frontend/src/context/AuthContext.tsx) with both `sahayai_user` and valid `sahayai_access_token` (+ JWT `exp` / `storage` event sync) so Guest Mode consistently displays `Sign In` and `Sign Out` appears only when logged in.
3. **Inline 5-Field Quick Form & Slide-Over Drawers (`page.tsx`, `BrowseCategoriesModal.tsx`, `RuleLedgerModal.tsx`):**
   - Restored `Quick Form` to the clean inline 5-field grid (`Age`, `Gender`, `Category`, `Annual Income`, `Occupation`) synced with the search bar's `State/UT` dropdown.
   - Converted both [`BrowseCategoriesModal.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/BrowseCategoriesModal.tsx) (`Browse 12 Categories`) and [`RuleLedgerModal.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/RuleLedgerModal.tsx) (`Inspect Rule Ledger`) into right-side slide-over drawers featuring live scheme previews, deterministic rule conditions, and one-click `"Check My Eligibility →"` triggers.
4. **Verification:** Passed `core-service` `mvn verify` (`80` unit + `1` IT), `ai-service` `ruff` + `pytest` (`23/23`), `frontend` `lint` + `build` (`12` routes, `0` warnings), and live E2E + SSR/CSS verification (`:3000`, `:8080`, `:8000`).
