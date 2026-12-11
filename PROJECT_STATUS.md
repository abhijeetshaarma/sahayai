# SahayAI — Project Status

**Last Updated:** 2026-12-12  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Pan-India State-by-State Scheme Expansion (135 Schemes across All 36 States/UTs) & Results/Guide UX Overhaul Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/how-we-decided`, `/intermediary`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`, `Health`: `/actuator/health` & `/api/health`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector (`sahayai-db`):** `localhost:5433` (`V1`–`V8` applied, **135 active schemes** across 46 Central + 89 State/UT across all 28 States & 8 UTs with >= 2 schemes per jurisdiction, 135 rules, **136 UTF-8 chunks**, 35 Pan-India offices, 23 registered languages)
- **Redis 7 (`sahayai-redis`):** `localhost:6380` (rate limiting + versioned scheme/eval/chat caches)

## Latest Milestone: State-by-State Scheme Ingestion & Results/Guide UX Overhaul (`feat/state-wise-schemes-and-results-guide`)
1. **Pan-India Catalog Expansion (`data/schemes_seed.json`, `data/raw_pdfs/`, `docs/data-sources.md`, `core-service`):**
   - Verified and added **39 official Central & State/UT schemes** (6 Central ministries: `pm-kusum`, `stand-up-india`, `sukanya-samriddhi-yojana`, `pm-matsya-sampada`, `pm-daksh`, `national-overseas-scholarship-sc`; plus 33 State/UT schemes across all previously 1-scheme jurisdictions), bringing total catalog coverage to **135 schemes** (`46` Central + `89` State/UT; `>= 2` verified schemes in every single one of all **36 States & UTs**), **136 clean UTF-8 PDFs/chunks** (`0` mojibake), benefit/overlap classifications in `BenefitStackerService.java`, and dynamic live per-state & honesty banners on `/` and `/schemes`.
2. **Search Results Cleanup & "How, Where & Documents Needed" Guide (`core-service` + `ai-service` + `frontend`):**
   - Consolidated the active consultation bar into 3 primary actions (`What-If Simulator`, `Rule Ledger`, `New Chat`) + `More Tools ▾` (`Family Members`, `Master Doc Kit`, `Print Summary`, `Share Plan`).
   - Merged `BatchedFollowupCard` and quick-reply follow-up chips into ONE card (`"Complete Missing Details to Unlock More Schemes"`).
   - Aligned status vocabulary across backend summaries, tabs, and badges (`Confirmed Eligible`, `Almost Eligible · Verify 1 field`, `Needs More Info`, `Not Eligible`), replaced raw `∈`/`∉` rule expressions in `ConditionNode.java` with plain citizen wording (`Course Level: Undergraduate`), added explicit window badges (`Open`, `Rolling`, `Window Closed / Check Next Cycle`), gave the sticky bottom input bar frosted non-overlapping clearance, and upgraded `ActionPlanDrawer.tsx` (clickable from any card title or `How & Docs Guide`) into a 2-section **Scheme Guide Drawer** (**How & Where to Apply** + **Documents Needed & How to Get Them** with Where to get it / What is required / Important checks).
3. **Verification:** Passed `core-service` `mvn verify` (`81` unit + `1` IT), `ai-service` `ruff` + `pytest` (`23/23`), `frontend` `lint` + `build` (`12` routes, `0` warnings), `ingest_all.py` (`136/136` chunks), `run_eval.py` (`613c479e-0c0e-4d55-b1c4-482f839e9e20`: `25/25` `1.0`), and live multi-state E2E verification (`:3000`, `:8080`, `:8000`).
