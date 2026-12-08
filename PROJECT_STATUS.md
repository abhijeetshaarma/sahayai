# SahayAI — Project Status

**Last Updated:** 2026-12-08  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Transparent Match Strength Ranking, Deduplicated Master Document Kit & Final Release Audit Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector:** `localhost:5433` (`sahayai-db`: `V1`–`V4` migrations, 77 schemes across Central + 28 States + 8 UTs with complete `documents_required`/`apply_url`/`source_url`, 77 rules, 78 UTF-8 chunks, 35 Pan-India offices, 23 registered languages)
- **Redis 7:** `localhost:6380` (`sahayai-redis`: active rate limiting + versioned scheme/eval/chat caches)

## Latest Milestone: Match Strength Ranking, Master Document Kit & Final Audit (`feat/match-ranking-and-master-doc-kit`)
1. **Transparent Match Strength & "Closest to Eligible" Ranking (`core-service` + `frontend`):**
   - Extended [`EvaluationResult`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/EvaluationResult.java), [`BenefitStackerService`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/BenefitStackerService.java) (`estimateForScheme`), and [`RuleEngineService`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/RuleEngineService.java) with deterministic `verifiedConditions`, `totalConditions`, `estimatedBenefitInr`, `benefitDisplayValue`, and status/fewest-missing-fields/verified-ratio ordering (`trace-v4|`).
   - Updated [documents.ts](file:///D:/Projects/SahayAI/frontend/src/lib/documents.ts) (`getMatchProgress`, `sortEligibilityItems`) and [page.tsx](file:///D:/Projects/SahayAI/frontend/src/app/page.tsx) with **`Sort: Closest to Eligible / Best Match` | `Highest Benefit` | `Soonest Deadline`**, match-strength pills (`Only 1 missing field needed`), verified-condition progress bars, 1-click **`Confirm <field> →`**, and **`Show all N schemes`** toggle.
2. **Deduplicated "Master Document Kit" (`frontend`):**
   - Built `buildMasterDocumentKit` in [documents.ts](file:///D:/Projects/SahayAI/frontend/src/lib/documents.ts) and [MasterDocumentKitDrawer.tsx](file:///D:/Projects/SahayAI/frontend/src/components/MasterDocumentKitDrawer.tsx) aggregating & canonically deduplicating required documents across matched `Eligible` / `Need Info` schemes with scheme-usage counts (`Required by X schemes`), merged variant labels, 1-click **`Have It`** synchronization, filters (`All`, `Missing`, `Ready`), and **`Export Combined Kit PDF`**.
3. **Verification:** Passed `core-service` `mvn verify` (`76` unit + `1` IT), `ai-service` `ruff` + `pytest` (`22/22`), `frontend` `lint` + `build` (`10` routes), and full live E2E checks (`:3000`, `:8080`, `:8000`).
