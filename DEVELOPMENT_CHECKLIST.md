# SahayAI — Development Checklist

## Phases 1–4: MVP Baseline (`v0.1.0`)
- [x] Workspace, Git (`abhijeetshaarma01@gmail.com`), and public GitHub repo `abhijeetshaarma/sahayai`
- [x] 36 Central & Odisha schemes in `data/schemes_seed.json`, 37 PDFs in `data/raw_pdfs/`, `data/eval_questions.json`
- [x] `core-service` (`V1__init.sql`, JWT + Refresh, BCrypt, RBAC, 11-field profile, Kleene 3-valued rule engine, Next-Question Selector, Checklist PDF export, Admin CRUD)
- [x] `ai-service` (PyMuPDF + Tesseract OCR, 300–500w/overlap chunker, `multilingual-e5-small`, hybrid pgvector+tsvector RRF, EN/HI/OR detection, 8-step orchestrator, `eval_runs`)
- [x] `frontend` (Next.js 15 + Tailwind CSS EN/HI/OR UI)
- [x] Green GitHub Actions CI & `v0.1.0` tag

## Phase 5: Post-MVP Stretch Features, Hardening & `v1.0.0`
- [x] **Stretch A — Voice Input/Output & Speech Abstraction:** Odia fallback TTS notice in `frontend` + `ai-service/app/speech/` (`GET /speech/capabilities`, `POST /speech/transcribe`, `POST /speech/synthesize`)
- [x] **Stretch B — Nearest CSC / Office Finder:** `V2__offices_and_reminders.sql`, `data/offices_seed.json` (15 offices across 10 Odisha districts), `GET /api/offices` with Haversine distance sorting, `/offices` interactive Leaflet map + `NearestOfficeDrawer`
- [x] **Stretch C — Deadline Email Reminders:** `deadline_reminders` table, `POST/GET/DELETE /api/reminders`, `@Scheduled` `ReminderDispatcher` (SMTP + Local Outbox fallback), `/schemes` & `/profile` UI integration
- [x] **Stretch D — WhatsApp / SMS Webhook Adapter:** `GET/POST /api/webhooks/messaging` (Meta verify + JSON + Twilio TwiML)
- [x] **Stretch E — PWA Offline Mode:** `manifest.json`, SVG icons, `/sw.js`, `PwaManager` offline banner, `localStorage` caching
- [x] **Hardening & Docs:** Enhanced `/api/health` & `/health`, structured request logging, updated `.env.example`, Compose files, `README.md`, `docs/*`
- [x] **Verification:** `core-service` `mvn verify` (65 unit + 1 Testcontainers IT), `ai-service` `ruff` + `pytest` (13/13), `frontend` `lint` + `build`, and live Phase 5 E2E smoke test
- [x] Merge `feat/post-mvp-stretch-and-hardening` -> `main`, verify CI green (Run `47313856505`), and tag `v1.0.0`

## Bugfix & UX Polish (`fix/ux-utf8-eligibility-polish`)
- [x] Render Markdown properly in chat messages (`react-markdown` + `remark-gfm`)
- [x] Fix UTF-8 mojibake (`?????`) in PDF generation, ingestion, DB, and HTTP responses + re-ingest (`37` chunks, `0` mojibake)
- [x] Remove empty `(Docs: )`, duplicate `**Grounded Official References:**`, and `NOT_ELIGIBLE` citation pollution
- [x] Fix strict upper-bound income extraction (`< 5 lakhs` -> `499999`) + humanize profile pills (`Income: < ₹5,00,000`)
- [x] Add `V3__update_housing_rules.sql` (`residence_type` + `owns_pucca_house` -> `NEED_INFO` for unconfirmed PMAY-U/PMAY-G) + collapsible hero, interactive tabs, and clickable quick-reply card
- [x] Re-run `mvn verify` (66 unit + 1 IT), `ruff` + `pytest` (15/15), `npm run lint && npm run build`, and live E2E verification

## Post-Fix Regression Sweep, Eval & Deployment Prep (`chore/regression-eval-and-deploy-prep`)
- [x] Harden `.env.example`, `infra/docker-compose.prod.yml`, `infra/deploy.sh`, and `docs/deployment.md`, and validate with `docker compose config -q`
- [x] Execute fresh evaluation harness run (`ai-service/scripts/run_eval.py`) -> persisted in `eval_runs` (`15/15`: `1.0` recall, `1.0` eligibility, `1.0` language accuracy)
- [x] Re-run full automated suites (`mvn verify`, `ruff`, `pytest`, `npm run lint && npm run build`) and live E2E regression sweep (`:3000`, `:8080`, `:8000`)

## Multilingual Accuracy, Real Data Audit & Final Polish (`fix/multilingual-ux-and-final-polish`)
- [x] Fix Devanagari/Odia numeral normalization (`०-९`, `୦-୯`), Indic social categories (`SC`/`ST`/`OBC`/`EWS`/`GENERAL`), Odisha districts (`Cuttack`, `Khordha`, `Puri`, etc.), `thousand`/`हजार`/`ହଜାର` income parsing, disability negation ordering (`No certified disability.` -> `false`), and contextual bare follow-up resolution (`orchestrator.py`)
- [x] Localize chat UI controls, follow-up prompts, and quick-reply chips (`en`/`hi`/`or`) so multi-turn quick replies stay in the citizen's language
- [x] Expand `test_chat_orchestrator.py` (`17/17` pytest passed), re-run `mvn verify` (`66` unit + `1` IT), `npm run lint && npm run build`, `run_eval.py` (`15/15`), and live EN/HI/OR multi-turn E2E checks

## Performance, Caching & Security Hardening (`perf/security-hardening-and-polish`)
- [x] Implement `VersionedCacheService` in `core-service` (`sahayai:catalog:version` invalidation on scheme/rule/PDF mutations, caching `/api/schemes`, `RuleEngineService`, and `ChatService` keyed by `version + lang + canonicalProfile + context`)
- [x] Harden `RateLimitFilter` (`/api/auth/login` & `/api/auth/register` 30 req/min, `/api/chat` & `/api/schemes/evaluate` 120 req/min, `X-Forwarded-For`, `X-RateLimit-*` & `Retry-After` headers), `GlobalExceptionHandler` (safe 500 error messaging), `SecurityConfig` (`nosniff`, `DENY`, `strict-origin-when-cross-origin`), and `AdminController` (`%PDF-` magic header + 25MB + path-traversal guards)
- [x] Harden `ai-service` (`hmac.compare_digest` internal key check, `CORSMiddleware`, 15MB speech payload limit, `.pdf` ingest suffix guard, `nosniff`, safe 500 JSON handler)
- [x] Verify `mvn verify` (`68` unit + `1` IT), `ruff` + `pytest` (`19/19`), `npm run lint && npm run build`, secret hygiene scan, and live Redis/RBAC/rate-limit/E2E verification

## Final End-to-End Audit & Docs Sync (`chore/final-audit-and-docs-sync`)
- [x] Sync `docs/architecture.md`, `docs/setup.md`, `docs/api.md`, `docs/troubleshooting.md`, and `README.md` with 13 profile fields, `V1`–`V3` Flyway migrations, Redis versioned caching, security hardening, and Windows `libpq.dll` guidance
- [x] Complete final clean runs of `mvn verify` (`68` unit + `1` IT), `ruff` + `pytest` (`19/19`), `npm run lint && npm run build`, and live E2E smoke check across `:3000`, `:8080`, and `:8000` (left running)

## Pan-India Schemes (All 28 States + 8 UTs) & All 22 Eighth Schedule Languages (`feat/pan-india-22-languages`)
- [x] Add Flyway `V4__22_languages_and_pan_india.sql` (`supported_languages` table with `en` + all 22 Eighth Schedule languages, plus Pan-India state/office indexes)
- [x] Build canonical registries (`LanguageRegistry`, `IndiaStateRegistry`, `ReferenceDataController` `/api/languages` & `/api/states` in `core-service`; `app/core/languages.py` & `/languages` in `ai-service`), state normalization (`Orissa` -> `Odisha`, `NCT of Delhi` -> `Delhi`), and 23-language validation (`AuthDtos`, `ChatService`, `SpeechProvider`)
- [x] Expand `language.py` Unicode block detection across all Indian scripts (Devanagari + Marathi lexical disambiguation, Bengali/Assamese, Gurmukhi, Gujarati, Odia, Tamil, Telugu, Kannada, Malayalam, Ol Chiki, Meitei Mayek, Perso-Arabic) and `provider.py` multi-script numeral normalization, 28 States + 8 UTs extraction, and localized answers/questions
- [x] Expand seed data to **77 curated Central, State & UT schemes** (covering all 28 States + 8 UTs), **78 ingested PDFs** (`0` errors, Urdu/Tahoma font rendering + `\x00` strip), **35 Pan-India offices**, and **25 evaluation questions**
- [x] Upgrade `frontend` (`Navbar` searchable 22-language selector, `register` 23-language dropdown, `/schemes` & `/offices` & `/profile` 28-State + 8-UT filters, regional BCP-47 Web Speech API fallback)
- [x] Verify `mvn verify` (`70` unit + `1` IT), `ruff` + `pytest` (`22/22`), `npm run lint && npm run build`, `run_eval.py` (`25/25`: `1.0` across all metrics), and live E2E checks across EN/HI/OR/TA/MR/BN/TE

## UI/UX Upgrade, Glass-Box Rule Audit Trail, Benefit Stacker & What-If Simulator (`feat/ui-audit-trail-benefit-stacker`)
- [x] Consolidate `Navbar.tsx` language switcher into a single unified `22+ Languages` selector and expand `i18n.ts` dynamic localization across all 23 languages
- [x] Add pre-chat 3-column Quick Explore & Live Coverage Strip (`36 States & UTs`, live `/api/health` counts, 5 Life Stage chips, capabilities), State/UT Quick Selector Pill in chat input bar (`ChatService.ChatRequest.state`), high-contrast `#059669` Send button, and auto-collapse of Hero + Quick Explore strip on first message
- [x] Implement deterministic `RuleCheckTrace` across `RuleNode` implementations, `EvaluationResult`, and `RuleEngineService`, plus `GET /api/schemes/{id}/citations` and `orchestrator.py` snippet forwarding
- [x] Build `RuleProofDrawer.tsx` (`"View Rule Proof"` button on every scheme card showing condition checks + real `document_chunks` PDF citations)
- [x] Implement `BenefitStackerService` (77-scheme classification + 8 mutual-exclusion/overlap conflict groups) + `BenefitStackerBanner.tsx` & interactive `WhatIfDrawer.tsx` (`POST /api/schemes/evaluate` + live deltas + profile save)
- [x] Verify `mvn verify` (`73` unit + `1` IT), `ruff` + `pytest` (`22/22`), `npm run lint && npm run build` (`10` routes), and live E2E verification (`:3000`, `:8080`, `:8000`)

## Document Readiness Checklist, Scheme Comparison Matrix & Production Verification (`feat/document-readiness-and-scheme-comparison`)
- [x] Fix `SchemeSeedLoader` (`@JsonProperty("documents_required")`, `apply_url`, `source_url`) with idempotent startup backfill across all 77 schemes + expose `deadline` on `EvaluationResult`
- [x] Add cross-page Document Readiness tracker (`documents.ts`, `DocumentReadinessWidget.tsx`) on scheme cards (`/` + `/schemes`) & `RuleProofDrawer` showing checked/missing documents and `Ready to Apply ✅` / percentage badges
- [x] Upgrade `ChecklistPdfService` & `ExportController` for `?checkedDocs=` readiness markers (`[READY]`/`[MISSING]`), WinAnsi `Rs.` sanitization (zero `????`), and public `POST /api/export/checklist` combined multi-scheme PDF download
- [x] Build Side-by-Side Scheme Comparison Matrix (`SchemeComparisonModal.tsx`) for 2–3 schemes across `/` and `/schemes` (eligibility + rule trace, level & state, estimated benefit, documents & readiness, deadline & portal links, `Clear Selection`, `Remove`, combined PDF export)
- [x] Verify `mvn verify` (`75` unit + `1` IT), `ruff` + `pytest` (`22/22`), `npm run lint && npm run build` (`10` routes), `POST /api/admin/eval/run` (`25/25`: `1.0`), and live E2E checks (`:3000`, `:8080`, `:8000`)

## Application Action Plan, Printable Summary & Final Release Audit (`feat/apply-roadmap-and-summary-export`)
- [x] Build step-by-step `"How-to-Apply & Missing-Docs Action Plan"` drawer (`ActionPlanDrawer.tsx`) for `ELIGIBLE` & `NEED_INFO` schemes (Step 1 profile verification/shortcuts, Step 2 interactive readiness + CSC office finder, Step 3 official links + deadline reminder + PDF)
- [x] Build `"Print / Save Summary"` modal (`PrintSummaryModal.tsx`) + `@media print` rules (`globals.css`) rendering clean print-styled citizen profile, Benefit Stack, scheme readiness, citations, and combined Checklist PDF export without nav chrome
- [x] Fix parenthetical document readiness matching edge case (`Bank Passbook (Aadhaar-seeded)` requires `Bank Passbook`, not `Aadhaar Card` alone) across `ChecklistPdfService.java` and `documents.ts` + reuse `formatProfilePill`
- [x] Verify `mvn verify` (`75` unit + `1` IT), `ruff` + `pytest` (`22/22`), `npm run lint && npm run build` (`10` routes), and full release-audit live E2E smoke test (`:3000`, `:8080`, `:8000`)

## Match Strength Ranking, Deduplicated Master Document Kit & Final Audit (`feat/match-ranking-and-master-doc-kit`)
- [x] Expose deterministic `verifiedConditions`, `totalConditions`, `estimatedBenefitInr`, and `benefitDisplayValue` on `EvaluationResult` (`RuleEngineService` + `BenefitStackerService.estimateForScheme`) with closest-to-eligible default sorting (`trace-v4|`)
- [x] Add `NEED_INFO` match strength badges (`Only 1 missing field needed`), rule verification progress bars, 1-click `Confirm <field> →`, `Best Match / Highest Benefit / Soonest Deadline` sorting, and `Show all N schemes` toggle in `page.tsx`
- [x] Build deduplicated `"Master Document Kit"` (`buildMasterDocumentKit` in `documents.ts` + `MasterDocumentKitDrawer.tsx`) with canonical doc counts (`Required by X schemes`), `Eligible Only` / `Eligible + Need Info` scope, `Missing` / `Ready` filters, 1-click `Have It` sync, and combined PDF export
- [x] Verify `mvn verify` (`76` unit + `1` IT), `ruff` + `pytest` (`22/22`), `npm run lint && npm run build` (`10` routes), and live E2E checks (`:3000`, `:8080`, `:8000`)

## Saved Scheme Shortlist & Deadline Urgency Badges (`feat/saved-shortlist-and-deadline-badges`)
- [x] Add `V5__saved_shortlist.sql` + `ShortlistController` (`/api/shortlist` GET/POST/PUT/DELETE) for authenticated persistence alongside `localStorage` guest shortlist state
- [x] Build `SavedShortlistDrawer.tsx`, `Navbar.tsx` `Shortlist (N)` badge, and `Save` / `Saved ✓` card toggles across `/` and `/schemes` with combined benefit total, Compare, Rule Proof, Document Readiness, Combined PDF, and `Clear Shortlist`
- [x] Implement deterministic `DeadlineStatusBadge.tsx` + `getDeadlineStatus`/`matchesDeadlineFilter` (`Approaching`, `Upcoming`, `Rolling / Open`, `Past`) across cards, Comparison Matrix, Action Plan, and Print Summary, plus `/api/schemes` `urgency` filter and `sortBy=deadline`
- [x] Verify `mvn verify` (`76` unit + `1` IT with `/api/shortlist` & `/api/schemes?urgency=...`), `ruff` + `pytest` (`22/22`), `npm run lint && npm run build` (`10` routes), and live E2E smoke test (`:3000`, `:8080`, `:8000`)

## Critical Correctness, Trust/Compliance, UX Rebuild & Novelty Features (`fix/correctness-trust-ux-and-novelty`)
- [x] Enforce strict 3-valued `ELIGIBLE` invariant (`verifiedConditions == totalConditions`, `AnyNode` trace alignment) + add `V6__correctness_trust_and_novelty.sql` rules for `ayushman-bharat-pmjay`, `pm-vidyalaxmi`, `nsp-post-matric-sc`, `nsp-minority-post-matric`, `pmmvy`, `mamata-odisha`, `janani-suraksha-yojana`
- [x] Add `IntentClassifier` unified ranking score, fix `college student` -> `course_level="undergraduate"` (never assumed `graduate`), relabel `Family annual income`, add `detectProfileContradictions`, and add Hinglish + UP extraction
- [x] Expand catalog to **88 schemes** (+11 across 70+ health, OBC/minority scholarships, widow/disability, workers, skilling, transgender, ex-servicemen) and **89 clean UTF-8 PDFs/chunks** (0 mojibake across all JSON/DB/PDFs)
- [x] Separate `BenefitStackerBanner` into Cash / Grants / Health Cover (per family limit) / Loan Interest Savings (slider) + add `NearMissService`, `BatchedFollowupCard`, `HouseholdDrawer`, `SharePlanModal`, `ReportIssueModal`, `/how-we-decided` (`/api/transparency`), `/intermediary` CSC Mode, `/api/tracker`, `/api/export/deadline/{id}.ics`, and stateless DPDP Guest Mode (`/api/chat/guest`, `/api/schemes/evaluate-guest`)
- [x] Rebuild `/` Landing (chat input IS hero, prominent Mic, `#059669` `Find Schemes`, 12 split category chips, Clear Local Data) & Results UI (2-line answer + top Listen, editable Understood pills + completeness meter, 4 confidence badges, inline rule checklist, `⋯` overflow menu, verdict-tied citations, mobile bottom nav)
- [x] Verify `mvn verify` (`78` unit + `1` IT), `ruff` + `pytest` (`23/23`), `npm run lint && npm run build` (`12` static pages), `ingest_all.py` (`89` chunks), `run_eval.py` (`25/25`: `1.0`), and full live E2E audit (`:3000`, `:8080`, `:8000`)

## WCAG 2.2 Light/Dark Theme, Navbar/Card Overhaul & Civic-Tech Novelty Suite (`feat/theme-navbar-novelty-suite`)
- [x] Add `ThemeContext.tsx`, semantic CSS variables (`--bg-canvas: #0B1120`, `--bg-surface: #111827`, `--border-subtle: #1E293B`, `--text-primary: #F1F5F9`, `--accent-emerald: #10B981`), `Sun`/`Moon` switcher + `A-`/`A+` font-scale controls, and flicker-free SSR bootstrap in `layout.tsx`
- [x] Clean up top `Navbar` (remove duplicate `CSC Mode`) & landing footer (remove duplicate language badge), standardize `"23" (22 Scheduled + EN)`, shorten chat placeholder, balance bottom landing cards, and add clickable **Recently Audited Official Sources** (`pm-vidyalaxmi.pdf`, `pmay-urban.pdf`, `nsp-post-matric.pdf`, `pm-kisan.pdf`)
- [x] Add `"Quick Form"` 5-field guided selector (`Age`, `Gender`, `Category`, `Annual Income`, `Occupation`), interactive `RuleLedgerModal` (`Inspect Rule Ledger`), separated benefit breakdown + loan slider + overlap flags + `.gov.in` badges + **1-Click Citizen Kit Export** in `SavedShortlistDrawer` & `ChecklistPdfService`, and `V7__tracker_statuses_and_polish.sql` (`SAVED`, `PREPARING_DOCS`, `APPLIED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`)
- [x] Re-verify `mvn verify` (`79` unit + `1` IT), `ruff` + `pytest` (`23/23`), `npm run lint && npm run build` (`12` static routes), and 9-step live E2E audit (`:3000`, `:8080`, `:8000`)


## Frontend Functionality, Dark-Mode Polish & Central/Odisha Catalog Expansion (`feat/dark-mode-polish-and-scheme-expansion`)
- [x] Fix Dark Mode border contrast (`#334155`), placeholder readability (`#94a3b8`), `Clear Local Data` contrast, unclipped full-width `Recently Audited Official Sources` rows (`Audited ✓`), and `23 / Languages (22+EN)` badge alignment (`globals.css`, `page.tsx`)
- [x] Build [`CategorySchemesDrawer.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/CategorySchemesDrawer.tsx) and wire all 12 Life Stage category chips to inspect matching schemes, rule criteria, document readiness, shortlist, and 1-click `"Check My Eligibility"`
- [x] Upgrade `Quick Form` to 6 fields (`Age`, `Gender`, `State / UT`, `Category`, `Annual Income`, `Occupation`), add **Featured Schemes Quick-Check Strip** (`PM-KISAN`, `PM-Vidyalaxmi`, `Ayushman Bharat PM-JAY`, `SUBHADRA`, `KALIA`, `PM Vishwakarma`), wire `Test Full Eligibility` into `RuleLedgerModal`, and add `Print Citizen Kit` + `Download Citizen Kit (PDF)` to `SavedShortlistDrawer.tsx`
- [x] Expand deterministic catalog to **96 schemes** (`pmsby`, `pmjjby`, `nfsa-onorc`, `kalia-odisha`, `shree-anna-abhiyan-odisha`, `mukhyamantri-bus-seva-odisha`, `aahaar-yojana-odisha`, `nirman-shramik-pucca-ghar-odisha`), add structured metadata across flagship schemes, generate 8 new UTF-8 PDFs (**97 chunks** ingested with `0` mojibake), add `V8__expand_central_and_odisha_source_circulars.sql`, and update `BenefitStackerService.java`, `SchemeSeedLoader.java`, `RuleEngineTest.java`, `CoreServiceIntegrationIT.java`, and `documents.ts`
- [x] Verify `mvn verify` (`80` unit + `1` IT), `ruff` + `pytest` (`23/23`), `npm run lint && npm run build` (`12` routes), `ingest_all.py` (`97` chunks), `run_eval.py` (`25/25`: `1.0`), and live E2E audit (`:3000`, `:8080`, `:8000`)


## Simplify & Declutter Frontend + Complete Remaining Audit Tasks (`feat/simplify-ui-and-complete-plan-tasks`)
- [x] Declutter [`Navbar.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/Navbar.tsx) to `SahayAI | Assistant | Schemes | How We Decided | Profile` + 4 utility controls (`Shortlist`, `Language (23)`, `Light/Dark` theme toggle, `Sign In`), keeping `/offices` accessible via mobile nav, footer links, and `/profile`
- [x] Consolidate `A- / A+` font-scale controls, `Clear Local Data`, `CSC / Helper Mode`, and `Nearest Offices` into a Guest-enabled Settings card inside [`profile/page.tsx`](file:///D:/Projects/SahayAI/frontend/src/app/profile/page.tsx)
- [x] Streamline [`page.tsx`](file:///D:/Projects/SahayAI/frontend/src/app/page.tsx) search bar (`Speak`, `State/UT`, text input, `Find Schemes`), place `"Prefer a guided form? Open Quick Form"` link directly beneath the input bar, limit starter examples cleanly in [`i18n.ts`](file:///D:/Projects/SahayAI/frontend/src/lib/i18n.ts) to 3 concise chips (Student, Farmer, Woman/Family), and replace the bottom featured grid & heavy cards with a single low-profile summary bar (`36 States & UTs · 96 Schemes · 23 Languages`, [`BrowseCategoriesModal.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/BrowseCategoriesModal.tsx), `Inspect Rule Ledger`)
- [x] Add `Report Rule` (`ReportIssueModal`) on [`schemes/page.tsx`](file:///D:/Projects/SahayAI/frontend/src/app/schemes/page.tsx), align [`how-we-decided/page.tsx`](file:///D:/Projects/SahayAI/frontend/src/app/how-we-decided/page.tsx) catalog fallbacks to `96` schemes, and re-verify `mvn verify` (`80` unit + `1` IT), `ruff` + `pytest` (`23/23`), `npm run lint && npm run build` (`12` routes), and full live E2E verification (`:3000`, `:8080`, `:8000`)


## Final UI/UX & Accessibility Polish (`polish/final-ui-ux-accessibility`)
- [x] Improve WCAG 2.2 AA contrast & keyboard focus rings (`globals.css`, `page.tsx`, `Navbar.tsx`): bright dark-mode placeholders (`#cbd5e1`), crisp disabled vs. active `#10B981`/`#020617` `Find Schemes` states, global `focus-visible:ring-2 focus-visible:ring-emerald-400` rings, search bar vertical dividers + `focus-within:ring-2 focus-within:ring-emerald-400/70`, and accessible `Switch to Light Theme` / `Switch to Dark Theme` labels/tooltips
- [x] Align the 3 starter prompt chips (`Student · ₹1.5L family income`, `Odisha farmer · 2 acres, ₹1.2L income`, `Woman, 32 · Maharashtra, ₹1.8L income`) onto a single `grid-cols-1 md:grid-cols-3` row (`page.tsx`, `i18n.ts`)
- [x] Deduplicate landing footer copy (`Line 1`: `36 States & UTs · 96 Schemes · 23 Languages · 97 Audited PDFs`; `Line 2`: `Privacy-first DPDP Guest Mode`) and harden [`AuthContext.tsx`](file:///D:/Projects/SahayAI/frontend/src/context/AuthContext.tsx) + [`Navbar.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/Navbar.tsx) so Guest Mode consistently displays `Sign In` and `Sign Out` appears only with an active session
- [x] Restyle `Quick Form` as an inline 5-field selector (`Age`, `Gender`, `Category`, `Annual Income`, `Occupation`) and convert [`BrowseCategoriesModal.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/BrowseCategoriesModal.tsx) (`Browse 12 Categories`) & [`RuleLedgerModal.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/RuleLedgerModal.tsx) (`Inspect Rule Ledger`) into right-side slide-over drawers with live scheme previews, deterministic rule conditions, and `"Check My Eligibility →"` CTA buttons
- [x] Re-verify `mvn verify` (`80` unit + `1` IT), `ruff` + `pytest` (`23/23`), `npm run lint && npm run build` (`12` routes), and full live E2E & SSR/CSS audit (`:3000`, `:8080`, `:8000`)


## Interactive Results View, What-If Simulator & Multi-Turn Refinement (`feat/results-polish-and-what-if-simulator`)
- [x] Add `All` status pill alongside `Confirmed / Eligible`, `Needs Info`, and `Not Eligible` (`aria-pressed`, live counts) on both [`page.tsx`](file:///D:/Projects/SahayAI/frontend/src/app/page.tsx) results and [`WhatIfDrawer.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/WhatIfDrawer.tsx)
- [x] Surface explicit `TRUE ✅` / `FALSE ❌` / `UNKNOWN ⚠️` inline rule condition badges, direct card **`Rule Proof`** button (`view-rule-proof-<slug>`), and active-bar **`Rule Ledger`** button (`active-inspect-rule-ledger-btn`)
- [x] Add `Education Level` (`whatif-education-select`) & `focus-visible:ring-2 focus-visible:ring-emerald-400` across [`WhatIfDrawer.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/WhatIfDrawer.tsx) so all 8 profile dimensions (`state`, `occupation`, `annual_income`, `social_category`, `age`, `gender`, `land_acres`, `education_level`) simulate cleanly in real time
- [x] Re-verify `mvn verify` (`80` unit + `1` IT), `ruff` + `pytest` (`23/23`), `npm run lint && npm run build` (`12` routes), and full live E2E checks (multi-turn context preservation, `< 5 lakhs` -> `499999`, zero `(Docs: )`, strict `ELIGIBLE` check, Checklist PDF export)


## Final Completion, Hardening & Docs Sync (`release/final-completion-and-audit`)
- [x] Fix `WhatIfDrawer.tsx` `education_level` enum mismatch (`"diploma"` -> `"iti_diploma"` matching `ProfileFieldRegistry.java`)
- [x] Create [`docs/rule-engine-spec.md`](file:///D:/Projects/SahayAI/docs/rule-engine-spec.md), regenerate [`docs/data-sources.md`](file:///D:/Projects/SahayAI/docs/data-sources.md) for all **96 schemes**, and update [`README.md`](file:///D:/Projects/SahayAI/README.md), [`docs/architecture.md`](file:///D:/Projects/SahayAI/docs/architecture.md), [`docs/api.md`](file:///D:/Projects/SahayAI/docs/api.md), and [`docs/setup.md`](file:///D:/Projects/SahayAI/docs/setup.md) + validate Compose configs (`docker compose config -q`)
- [x] Execute full automated test verification (`mvn verify` `80` unit + `1` IT, `ruff` + `pytest` `23/23`, `npm run lint && npm run build` `12` routes), fresh evaluation run `f72203a5-7fc4-4a8b-80a3-d53374615e2d` (`25/25`: `1.0`), and full live E2E release smoke run (`:3000`, `:8080/actuator/health`, `:8000/health`)

## Systematic State-by-State Scheme Ingestion & Results Guide (`feat/state-wise-schemes-and-results-guide`)
- [x] Verify & expand `data/schemes_seed.json`, `data/raw_pdfs/`, and `docs/data-sources.md` by +39 official schemes -> **135 total schemes** (`46` Central + `89` State/UT, `>= 2` verified schemes across every one of all **36 States & UTs**), **136 UTF-8 PDFs/chunks**, and full [`BenefitStackerService.java`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/BenefitStackerService.java) overlap/benefit metadata + live per-state & honesty banners on `/` and `/schemes`
- [x] Consolidate top results controls into `What-If Simulator`, `Rule Ledger`, `New Chat` + `More Tools ▾` dropdown, merge stacked follow-up cards into one [`BatchedFollowupCard.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/BatchedFollowupCard.tsx) (`"Complete Missing Details to Unlock More Schemes"`), align status labels (`Confirmed Eligible`, `Almost Eligible`, `Needs More Info`, `Not Eligible`), remove raw `∈`/`∉` rule symbols in [`ConditionNode.java`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/ConditionNode.java), add `Open` / `Rolling` / `Window Closed / Check Next Cycle` window badges in [`documents.ts`](file:///D:/Projects/SahayAI/frontend/src/lib/documents.ts), and give bottom input bar frosted non-overlapping scroll clearance
- [x] Upgrade [`ActionPlanDrawer.tsx`](file:///D:/Projects/SahayAI/frontend/src/components/ActionPlanDrawer.tsx) (opened via scheme title click or `How & Docs Guide`) into a 2-section **Scheme Guide Drawer** (**How & Where to Apply** + **Documents Needed & How to Get Them** with Where to get it / What is required / Important checks)
- [x] Re-verify `mvn verify` (`81` unit + `1` IT), `ruff` + `pytest` (`23/23`), `npm run lint && npm run build` (`12` routes), `ingest_all.py` (`136` chunks), `run_eval.py` (`613c479e-0c0e-4d55-b1c4-482f839e9e20`: `25/25` `1.0`), and live multi-state E2E checks (`:3000`, `:8080`, `:8000`)
