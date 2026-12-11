# SahayAI — Project Status

**Last Updated:** 2026-12-12  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Simplified & Decluttered Frontend + All Remaining Build Plan & Audit Tasks Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/how-we-decided`, `/intermediary`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector (`sahayai-db`):** `localhost:5433` (`V1`–`V8` applied, **96 active schemes** across Central + 28 States + 8 UTs, 96 rules, **97 UTF-8 chunks**, 35 Pan-India offices, 23 registered languages)
- **Redis 7 (`sahayai-redis`):** `localhost:6380` (rate limiting + versioned scheme/eval/chat caches)

## Latest Milestone: Simplify & Declutter Frontend + Complete Audit Tasks (`feat/simplify-ui-and-complete-plan-tasks`)
1. **Minimal Top Header (`Navbar.tsx`) & Settings Consolidation (`profile/page.tsx`):**
   - Decluttered desktop nav links to `SahayAI | Assistant | Schemes | How We Decided | Profile` (+ `Admin` when signed in as `ADMIN`), and narrowed right utility bar strictly to `Shortlist`, `Language (23)`, `Light/Dark` theme toggle, and `Sign In` / `Sign Out`.
   - Moved `A- / A+` font-size accessibility controls, `Clear Local Data` (DPDP right-to-erasure), `CSC / Helper Mode` (`/intermediary`), and `Nearest Offices` (`/offices`) into a Guest-compatible Settings panel inside [`profile/page.tsx`](file:///D:/Projects/SahayAI/frontend/src/app/profile/page.tsx).
2. **Streamlined Search Hero, 3 Starter Chips & Low-Profile Bottom Summary (`page.tsx`, `i18n.ts`, `BrowseCategoriesModal.tsx`):**
   - Kept only `Speak`, `State/UT` (`All India` default), main input, and high-contrast `Find Schemes` inside the search bar, moving `"Prefer a guided form? Open Quick Form"` directly beneath the bar.
   - Standardized starter prompts across `en`/`hi`/`or` and regional languages in [`i18n.ts`](file:///D:/Projects/SahayAI/frontend/src/lib/i18n.ts) to **3 concise single-row starter chips** (Student, Farmer, Woman/Family).
   - Removed the 6-card featured strip and heavy 2-card grid from `/`, replacing them with a low-profile summary bar (`36 States & UTs · 96 Schemes · 23 Languages`), [`BrowseCategoriesModal.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/BrowseCategoriesModal.tsx) (`Browse 12 Categories` -> [`CategorySchemesDrawer.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/CategorySchemesDrawer.tsx)), and `Inspect Rule Ledger`.
3. **Completed Remaining Audit Items:** Added `Report Rule` (`ReportIssueModal`) to all scheme cards on [`schemes/page.tsx`](file:///D:/Projects/SahayAI/frontend/src/app/schemes/page.tsx), aligned [`how-we-decided/page.tsx`](file:///D:/Projects/SahayAI/frontend/src/app/how-we-decided/page.tsx) fallback counts to **96 schemes**, and verified all suites green (`mvn verify` `80` unit + `1` IT, `ruff` + `pytest` `23/23`, `npm run lint && npm run build` `12` routes) plus live E2E checks (`:3000`, `:8080`, `:8000`).
