# SahayAI — Project Status

**Last Updated:** 2026-12-12  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Final Release Audit, Enum Alignment & Docs Sync Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/how-we-decided`, `/intermediary`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`, `Health`: `/actuator/health` & `/api/health`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector (`sahayai-db`):** `localhost:5433` (`V1`–`V8` applied, **96 active schemes** across Central + 28 States + 8 UTs, 96 rules, **97 UTF-8 chunks**, 35 Pan-India offices, 23 registered languages)
- **Redis 7 (`sahayai-redis`):** `localhost:6380` (rate limiting + versioned scheme/eval/chat caches)

## Latest Milestone: Final Gap Audit, Enum Alignment, Docs Sync & Release Sign-Off (`release/final-completion-and-audit`)
1. **Code & Validation Alignment (`WhatIfDrawer.tsx` + `ProfileFieldRegistry`):**
   - Aligned `WhatIfDrawer` `education_level` enum value (`"diploma"` $\rightarrow$ `"iti_diploma"`) with [`ProfileFieldRegistry.java`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/profile/ProfileFieldRegistry.java) so all 19 validated profile attributes evaluate seamlessly in both Guest and Authenticated modes.
2. **Documentation & Architecture Sync (`README.md`, `docs/*`):**
   - Created missing [`docs/rule-engine-spec.md`](file:///D:/Projects/SahayAI/docs/rule-engine-spec.md) detailing Composite `RuleNode` AST, Kleene 3-valued truth tables, strict `ELIGIBLE` invariant, 19-field registry, unified ranking, `NextQuestionSelector`, `NearMissService`, and 4-bucket `BenefitStackerService`.
   - Regenerated [`docs/data-sources.md`](file:///D:/Projects/SahayAI/docs/data-sources.md) directly from `data/schemes_seed.json` (all **96 curated schemes** across 36 Indian States/UTs & Central schemes).
   - Synced [`README.md`](file:///D:/Projects/SahayAI/README.md), [`docs/architecture.md`](file:///D:/Projects/SahayAI/docs/architecture.md), [`docs/api.md`](file:///D:/Projects/SahayAI/docs/api.md), and [`docs/setup.md`](file:///D:/Projects/SahayAI/docs/setup.md) with `96` schemes, `97` PDFs, `35` offices, `23` languages, `19` profile fields, `V1`–`V8` migrations, WCAG 2.2 Light/Dark themes, and DPDP Guest Mode endpoints.
3. **Verification:** Passed `core-service` `mvn verify` (`80` unit + `1` IT), `ai-service` `ruff` + `pytest` (`23/23`), `frontend` `lint` + `build` (`12` routes, `0` warnings), Compose config validation (`docker compose config -q`), `run_eval.py` (`f72203a5-7fc4-4a8b-80a3-d53374615e2d`: `25/25` `1.0`), and live release E2E suite (`:3000`, `:8080`, `:8000`).
