# SahayAI — Project Status

**Last Updated:** 2026-12-08  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Step-by-Step How-to-Apply Action Plan, Printable Eligibility Summary & Final Release Audit Complete — All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector:** `localhost:5433` (`sahayai-db`: `V1`–`V4` migrations, 77 schemes across Central + 28 States + 8 UTs with complete `documents_required`/`apply_url`/`source_url`, 77 rules, 78 UTF-8 chunks, 35 Pan-India offices, 23 registered languages)
- **Redis 7:** `localhost:6380` (`sahayai-redis`: active rate limiting + versioned scheme/eval/chat caches)

## Latest Milestone: Application Action Plan, Printable Eligibility Summary & Final Release Audit (`feat/apply-roadmap-and-summary-export`)
1. **Step-by-Step "How-to-Apply & Missing-Docs Action Plan" (`frontend`):**
   - Built [ActionPlanDrawer.tsx](file:///D:/Projects/SahayAI/frontend/src/components/ActionPlanDrawer.tsx) accessible via **`"Action Plan"`** on every `Eligible` & `Need Info` scheme card in [page.tsx](file:///D:/Projects/SahayAI/frontend/src/app/page.tsx):
     - **Step 1 — Profile & Eligibility Verification:** Lists verified rule checks (`TRUE`) and missing fields (`NEED_INFO`) with 1-click **"Confirm in Chat"** & **"Test in What-If Simulator"** shortcuts.
     - **Step 2 — Document Preparation & CSC Help:** Embeds interactive [DocumentReadinessWidget.tsx](file:///D:/Projects/SahayAI/frontend/src/components/DocumentReadinessWidget.tsx), highlights missing docs, and links to **`NearestOfficeDrawer`** + `/offices` map.
     - **Step 3 — Submission, Official Source & Reminder:** Direct **`Apply on Official Portal`**, **`Official Notification`**, 7-day **`Set Deadline Reminder`** (`/api/reminders`), and **`Download Readiness Checklist PDF`**.
2. **Printable / Exportable Citizen Eligibility Summary (`frontend`):**
   - Built [PrintSummaryModal.tsx](file:///D:/Projects/SahayAI/frontend/src/components/PrintSummaryModal.tsx) and `@media print` styling in [globals.css](file:///D:/Projects/SahayAI/frontend/src/app/globals.css) (`printing-summary` class hiding navigation chrome) displaying Confirmed Citizen Profile (reusing `formatProfilePill` from [documents.ts](file:///D:/Projects/SahayAI/frontend/src/lib/documents.ts)), Combined Benefit Stack + conflict deductions, `Eligible` & `Need Info` scheme readiness breakdowns, official PDF citations, **`Print / Save as PDF`**, and **`Eligible Checklist PDF`**.
3. **Document Readiness Edge-Case Fix (`core-service` + `frontend`):**
   - Stripped parenthetical qualifiers `( ... )` before canonical matching in [`ChecklistPdfService`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/export/ChecklistPdfService.java) and [documents.ts](file:///D:/Projects/SahayAI/frontend/src/lib/documents.ts) so checking `Aadhaar Card` no longer falsely satisfies `Bank Passbook (Aadhaar-seeded)`.
4. **Verification:** Passed `core-service` `mvn verify` (`75` unit + `1` IT), `ai-service` `ruff` + `pytest` (`22/22`), `frontend` `lint` + `build` (`10` routes), and full release-audit E2E checks across `:3000`, `:8080`, and `:8000`.
