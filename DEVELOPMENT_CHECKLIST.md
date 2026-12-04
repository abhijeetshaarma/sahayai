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
