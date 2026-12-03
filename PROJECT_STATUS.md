# SahayAI — Project Status

**Last Updated:** 2026-12-04  
**Repository Target:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Phase 1 — Repository Setup, Documentation, and Data Baseline

## Environment Verification
- **Git:** `2.56.0.windows.2` (local user configured: `Abhijeet Kumar Sharma <abhijeetshaarma01@gmail.com>`)
- **GitHub CLI (`gh`):** `2.106.0` (authenticated as `abhijeetshaarma`, email `abhijeetshaarma01@gmail.com`)
- **Java:** Temurin `21.0.13.1` LTS (`JAVA_HOME` default was JDK 25; using JDK 21 for Maven builds)
- **Maven:** `3.10.0`
- **Python:** `3.12.3`
- **Node.js / npm:** `v26.3.0` / `11.16.0`
- **Docker / Compose:** `29.10.1` / `v5.8.1` (daemon running)
- **Tesseract OCR (host):** `v5.5.3` (`eng`, `osd` on host; `eng`, `hin`, `ori` configured in `ai-service` Docker image)
- **LLM API Keys in Env:** Not set yet (building multi-provider abstraction + offline fallback; will request key / deployment target when ready for live external LLM calls & hosting)

## Active Architecture
1. `frontend/` — Next.js + Tailwind CSS (English, Hindi, Odia UI, chat, schemes, profile, admin panel, PDF checklist download, feedback, Web Speech API voice stretch)
2. `core-service/` — Java 21 + Spring Boot 3 (Auth/JWT/RBAC, Profiles, Schemes, Kleene 3-valued Rule Engine, Next-Question Selector, Admin CRUD, Checklist PDF export, Flyway migrations)
3. `ai-service/` — Python 3.12 + FastAPI (PyMuPDF + Tesseract OCR ingestion, `multilingual-e5-small` embeddings, hybrid vector + `tsvector` retrieval, Unicode language detection, profile extraction, grounded chat orchestration, evaluation harness)
4. `infra/` & `docker-compose.yml` — PostgreSQL 16 + pgvector (`pgvector/pgvector:pg16`), Redis 7 (`redis:7`), Caddyfile / deploy configs
