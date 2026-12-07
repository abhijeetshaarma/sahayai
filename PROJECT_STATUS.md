# SahayAI — Project Status

**Last Updated:** 2026-12-07  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** UI/UX Upgrade, Glass-Box Rule Audit Trail, Combined Benefit Stacker & Interactive What-If Simulator Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector:** `localhost:5433` (`sahayai-db`: `V1`–`V4` migrations, 77 schemes across Central + 28 States + 8 UTs, 77 rules, 78 UTF-8 chunks, 35 Pan-India offices, 23 registered languages)
- **Redis 7:** `localhost:6380` (`sahayai-redis`: active rate limiting + versioned scheme/eval/chat caches)

## Latest Milestone: Glass-Box Rule Proof, Benefit Stacker, What-If Simulator & UI Upgrade (`feat/ui-audit-trail-benefit-stacker`)
1. **UI/UX Upgrades (`frontend`):**
   - Consolidated header language switching into a **single unified `22+ Languages` selector** (`Navbar.tsx`) dynamically localizing hero subtitle, input placeholder, and sample prompt chips across English + 22 Eighth Schedule languages (`i18n.ts`).
   - Added a compact **3-column Quick Explore & Live Coverage Strip** directly below the input bar (`36 States & UTs`, live scheme/citation counts from `/api/health`, interactive 5 life-stage chips, platform capability summary) + **State / UT Quick Selector Pill** (`state-scope-selector`) in the chat input bar.
   - Upgraded `Send` button contrast (muted disabled slate vs high-contrast `#059669` active emerald) and auto-collapsed both the top Hero banner and pre-chat Quick Explore strip once conversation starts.
2. **Novelty Feature 1 — Glass-Box Rule Audit Trail (`core-service` + `ai-service` + `frontend`):**
   - Added `RuleCheckTrace` (`TRUE` / `FALSE` / `UNKNOWN`) across `ConditionNode`, `AllNode`, `AnyNode`, `NotNode`, `RuleEngineService`, `/internal/eligibility/evaluate`, `/api/schemes/evaluate`, and `/api/chat`.
   - Added `GET /api/schemes/{id}/citations` (`SchemeController`) querying indexed `document_chunks` excerpts + snippet forwarding in `orchestrator.py`.
   - Built **`RuleProofDrawer.tsx`** accessible via **`"View Rule Proof"`** on every scheme card across `Eligible`, `Need Info`, and `Not Eligible` tabs.
3. **Novelty Feature 2 — Combined Benefit Stacker & Interactive What-If Simulator (`core-service` + `frontend`):**
   - Implemented deterministic **`BenefitStackerService`** classifying financial entitlements across all 77 schemes and detecting **8 mutually exclusive / overlapping scheme families** (e.g., `HEALTH_HOSPITALIZATION_COVER`, `SOCIAL_SECURITY_PENSION`, `FARMER_PM_KISAN_COMBINED`, `HOUSING_CAPITAL_GRANT`, `POST_MATRIC_SCHOLARSHIP`, `MATERNITY_CASH_GRANT`, `CONTRIBUTORY_PENSION`, `ENTERPRISE_CREDIT_OVERLAP`).
   - Built **`BenefitStackerBanner.tsx`** at the top of `Eligible` results + interactive **`WhatIfDrawer.tsx`** (`State / UT`, `Annual Income`, `Social Category`, `Occupation`, `Land Acres`, `Age`, `Gender`, `Area`, `Pucca House`, `Disability`) recalculating live via `POST /api/schemes/evaluate`.
4. **Verification:** Passed `core-service` `mvn verify` (`73` unit + `1` IT), `ai-service` `ruff` + `pytest` (`22/22`), `frontend` `lint` + `build` (`10` routes), and full live E2E checks across `:3000`, `:8080`, and `:8000`.
