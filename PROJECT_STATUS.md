# SahayAI — Project Status

**Last Updated:** 2026-12-12  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Interactive Results View, What-If Simulator & Multi-Turn Refinement Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/how-we-decided`, `/intermediary`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector (`sahayai-db`):** `localhost:5433` (`V1`–`V8` applied, **96 active schemes** across Central + 28 States + 8 UTs, 96 rules, **97 UTF-8 chunks**, 35 Pan-India offices, 23 registered languages)
- **Redis 7 (`sahayai-redis`):** `localhost:6380` (rate limiting + versioned scheme/eval/chat caches)

## Latest Milestone: Results View, What-If Simulator & Multi-Turn Refinement (`feat/results-polish-and-what-if-simulator`)
1. **Above-the-Fold Results Filtering & Visual States (`page.tsx`, `i18n.ts`):**
   - Added complete 4-tab status filtering (`Confirmed / Eligible`, `Needs Info`, `Not Eligible`, `All`) with active `aria-pressed` states and counts across chat results and [`WhatIfDrawer.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/WhatIfDrawer.tsx).
   - Upgraded inline scheme card condition checks to explicit colored `TRUE ✅` / `FALSE ❌` / `UNKNOWN ⚠️` pills, placed **`Rule Proof`** (`view-rule-proof-<slug>`) directly in card footers, and added **`Rule Ledger`** (`active-inspect-rule-ledger-btn`) in the active consultation bar.
2. **Interactive What-If Profile Simulator & Multi-Turn Refinement (`WhatIfDrawer.tsx`, `page.tsx`):**
   - Added `Education Level` (`whatif-education-select`) alongside `State / UT`, `Occupation`, `Family Annual Income`, `Age`, `Land Holding`, `Social Category`, `Gender`, `Area`, `SECC/BPL/Ration Card`, `Notified QHEI College`, `Owns Pucca House`, and `Disability`, plus `focus-visible:ring-2 focus-visible:ring-emerald-400` rings and `TRUE ✅`/`FALSE ❌`/`UNKNOWN ⚠️` badges inside simulated result cards.
   - Verified multi-turn profile retention, `"less than 5 lakhs"` -> `499999` extraction, verdict-tied citations (zero `(Docs: )` / zero `????`), strict 3-valued `ELIGIBLE` gating, and Checklist PDF export (`%PDF-`).
3. **Verification:** Passed `core-service` `mvn verify` (`80` unit + `1` IT), `ai-service` `ruff` + `pytest` (`23/23`), `frontend` `lint` + `build` (`12` routes, `0` warnings), and full live E2E + bundle audit (`:3000`, `:8080`, `:8000`).
