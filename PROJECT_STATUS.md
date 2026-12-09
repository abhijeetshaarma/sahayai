# SahayAI — Project Status

**Last Updated:** 2026-12-10  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Critical Correctness, Trust/Compliance, UX Rebuild & Novelty Features Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/how-we-decided`, `/intermediary`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector:** `localhost:5433` (`sahayai-db`: `V1`–`V6` migrations, **88 active schemes** across Central + 28 States + 8 UTs with verified source circulars and `last_verified` timestamps, 88 rules, **89 UTF-8 chunks**, 35 Pan-India offices, 23 registered languages)
- **Redis 7:** `localhost:6380` (`sahayai-redis`: active rate limiting + versioned scheme/eval/chat caches)

## Latest Milestone: Critical Correctness, Trust, UX Rebuild & Novelty Features (`fix/correctness-trust-ux-and-novelty`)
1. **Strict Three-Valued Eligibility & Invariant Guard:**
   - [`RuleEngineService`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/RuleEngineService.java) & [`AnyNode`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/AnyNode.java) enforce strict `ELIGIBLE` confirmation (`verifiedConditions == totalConditions` and zero `UNKNOWN`/`FALSE` checks). Audited and updated rules via [`V6__correctness_trust_and_novelty.sql`](file:///D:/Projects/SahayAI/core-service/src/main/resources/db/migration/V6__correctness_trust_and_novelty.sql) for `ayushman-bharat-pmjay`, `pm-vidyalaxmi`, `nsp-post-matric-sc`, `nsp-minority-post-matric`, `pmmvy`, `mamata-odisha`, and `janani-suraksha-yojana`.
2. **Intent-Aware Unified Ranking & Profile Accuracy:**
   - Created [`IntentClassifier`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/IntentClassifier.java) so queries like `"scholarships"` prioritize relevant scholarship schemes first in `NEED_INFO` and sort prose/cards identically.
   - Fixed [`provider.py`](file:///D:/Projects/SahayAI/ai-service/app/llm/provider.py) so `"college student"` / `"B.Tech student"` sets `course_level="undergraduate"` (without assuming completed `education_level="graduate"`), relabeled `annual_income` to `"Family annual income"`, added Hinglish + UP alias extraction, prompt-injection sanitization, and profile contradiction warnings ([`ProfileFieldRegistry`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/profile/ProfileFieldRegistry.java)).
3. **Catalog Expansion, Separated Benefit Stacker & Novelty Roadmap:**
   - Expanded catalog from 77 to **88 schemes** (+11 high-need Central schemes across Vaya Vandana 70+, PM-YASASVI OBC, NSP Minority, Widow/Disability Pensions, PM-SYM, BOCW, PMKVY 4.0, NAPS-2, SMILE Transgender, and PMSS Ex-Servicemen) and **89 clean UTF-8 PDF chunks** with zero `???` mojibake.
   - Rebuilt [`BenefitStackerBanner.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/BenefitStackerBanner.tsx) & [`BenefitStackerService`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/BenefitStackerService.java) into 4 distinct buckets (Annual Cash, One-Time Grants, Health Cover per family limit, Loan Interest Savings with interactive loan slider) + conflict warnings.
   - Added **DPDP Privacy-First Guest Chat & What-If** (`/api/chat/guest`, `/api/schemes/evaluate-guest`), **Counterfactual Near-Misses** ([`NearMissService`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/NearMissService.java)), **Batched Follow-Up Card**, **Interactive Profile Confirmation + DigiLocker Mock Sync**, **CSC / Helper Mode** (`/intermediary`), **Public Transparency Ledger** (`/how-we-decided`, `/api/transparency`), **Error Reporting** (`/api/reports/error`), **Application Trackers** (`/api/tracker`), **Household Evaluator** (`/api/household`), and **Calendar `.ics` Export** (`/api/export/deadline/{id}.ics`).
4. **Verification:** Passed `core-service` `mvn verify` (`78` unit + `1` IT), `ai-service` `ruff` + `pytest` (`23/23`), `frontend` `lint` + `build` (`12` static pages, `0` warnings), `run_eval.py` (`25/25`: `1.0` across all metrics), and full live E2E audit (`:3000`, `:8080`, `:8000`).
