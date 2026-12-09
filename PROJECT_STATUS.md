# SahayAI ? Project Status

**Last Updated:** 2026-12-10  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Saved Scheme Shortlist, Deadline Urgency Badges & Final Release Audit Complete ? All Local Services Running

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector:** `localhost:5433` (`sahayai-db`: `V1`?`V5` migrations, 77 schemes across Central + 28 States + 8 UTs with complete `documents_required`/`apply_url`/`source_url`, 77 rules, 78 UTF-8 chunks, 35 Pan-India offices, 23 registered languages)
- **Redis 7:** `localhost:6380` (`sahayai-redis`: active rate limiting + versioned scheme/eval/chat caches)

## Latest Milestone: Saved Scheme Shortlist & Deadline Urgency Badges (`feat/saved-shortlist-and-deadline-badges`)
1. **Saved / Bookmarked Scheme Shortlist (`core-service` + `frontend`):**
   - Added Flyway [`V5__saved_shortlist.sql`](file:///D:/Projects/SahayAI/core-service/src/main/resources/db/migration/V5__saved_shortlist.sql) (`saved_shortlists` table) and [`ShortlistController`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/scheme/ShortlistController.java) (`/api/shortlist` `GET`, `POST /{id}`, `PUT`, `DELETE /{id}`, `DELETE`) returning shortlisted items with `estimatedBenefitInr` and `benefitDisplayValue`.
   - Built cross-page browser storage + authenticated account sync in [documents.ts](file:///D:/Projects/SahayAI/frontend/src/lib/documents.ts), [SavedShortlistDrawer.tsx](file:///D:/Projects/SahayAI/frontend/src/components/SavedShortlistDrawer.tsx), [Navbar.tsx](file:///D:/Projects/SahayAI/frontend/src/components/Navbar.tsx) (`Shortlist` counter badge), [page.tsx](file:///D:/Projects/SahayAI/frontend/src/app/page.tsx), and [schemes/page.tsx](file:///D:/Projects/SahayAI/frontend/src/app/schemes/page.tsx) (`Save` / `Saved ✓` card buttons, combined benefit banner, Compare / Rule Proof / Document Readiness / Combined Checklist PDF jumps, and `Clear Shortlist`).
2. **Application Deadline & Urgency Indicators (`core-service` + `frontend`):**
   - Added [`DeadlineStatusBadge.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/DeadlineStatusBadge.tsx) and deterministic classifier helpers (`getDeadlineStatus`, `matchesDeadlineFilter`) in [documents.ts](file:///D:/Projects/SahayAI/frontend/src/lib/documents.ts) distinguishing `Approaching` (≤ 30 days), `Upcoming` (> 30 days), `Rolling / Open`, and `Past / Renewal` across scheme cards, Comparison Matrix, Action Plan, and Print Summary.
   - Added `urgency` filtering (`approaching`, `upcoming`, `dated`, `rolling`, `past`) and `sortBy=deadline` sorting to [`SchemeController`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/scheme/SchemeController.java), [`SchemeService`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/scheme/SchemeService.java), [`VersionedCacheService`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/cache/VersionedCacheService.java), [page.tsx](file:///D:/Projects/SahayAI/frontend/src/app/page.tsx), and [schemes/page.tsx](file:///D:/Projects/SahayAI/frontend/src/app/schemes/page.tsx) (also cleaned stray `?` card punctuation to proper UTF-8 `·`, `✓`, `→`).
3. **Verification:** Passed `core-service` `mvn verify` (`76` unit + `1` IT), `ai-service` `ruff` + `pytest` (`22/22`), `frontend` `lint` + `build` (`10` routes), and full live E2E checks (`:3000`, `:8080`, `:8000`).
