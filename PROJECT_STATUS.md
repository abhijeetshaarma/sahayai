# SahayAI — Project Status

**Last Updated:** 2026-12-04  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Phase 5 Complete — Post-MVP Stretch Features, Hardening & `v1.0.0` Release Ready

## Running Localhost Services
- **Frontend (Next.js 15 + PWA):** `http://localhost:3000` (`/`, `/schemes`, `/offices`, `/profile`, `/login`, `/register`, `/admin`)
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector:** `localhost:5433` (`sahayai-db`: `V1__init.sql` + `V2__offices_and_reminders.sql`, 36 schemes, 36 rules, 37 chunks, 15 Odisha offices)
- **Redis 7:** `localhost:6380` (`sahayai-redis`)

## Implemented Phase 5 Capabilities
1. **Multilingual Voice Input/Output & Speech Abstraction:** Polished `en-IN` / `hi-IN` / `or-IN` Web Speech API with graceful Odia TTS fallback notice + `ai-service/app/speech/provider.py` (`BrowserFallbackSpeechProvider` and `CloudSpeechProvider`).
2. **Nearest CSC / Government Office Finder (`/offices`):** `V2__offices_and_reminders.sql` + `data/offices_seed.json` (15 offices across 10 Odisha districts), `GET /api/offices` with Haversine distance sorting, Leaflet + OpenStreetMap interactive map, scheme drawer integration, and Google Maps directions links.
3. **Deadline Reminders (`POST/GET/DELETE /api/reminders`):** `@Scheduled` `ReminderDispatcher` supporting SMTP or safe Local Outbox simulation when `SMTP_HOST` is blank, plus `/schemes` and `/profile` UI controls.
4. **WhatsApp / SMS Webhook Adapter (`/api/webhooks/messaging`):** Meta verification challenge + JSON/Twilio TwiML handler routed through the deterministic rule engine + RAG pipeline.
5. **PWA Offline Mode:** `manifest.json`, SVG icons, `/sw.js` service worker, offline status banner, and `localStorage` caching for schemes, offices, and citizen profile.
6. **Hardening:** Structured request logging in both services (`RequestLoggingFilter` + FastAPI middleware) and enhanced `/api/health` + `/health` readiness metrics.

## Optional External Integrations (Not Required Locally)
- `LLM_PROVIDER` (`gemini`/`groq`/`openai`) + `LLM_API_KEY` (currently `mock` grounded synthesizer).
- `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` (currently Local Outbox simulation).
- `SPEECH_PROVIDER=bhashini|cloud` + `SPEECH_API_KEY`/`SPEECH_API_URL`.
- Twilio / Meta WhatsApp live credentials & public cloud hosting target.
