# SahayAI Deployment & Operations Guide

## Option A: Full Docker Compose (Local or Single-VM Production)
1. Copy `.env.example` to `.env` and set strong secrets (`POSTGRES_PASSWORD`, `JWT_SECRET`, `INTERNAL_API_KEY`, `ADMIN_BOOTSTRAP_PASSWORD`, `LLM_PROVIDER`, `LLM_API_KEY`, `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` if enabling live email reminders, `WHATSAPP_VERIFY_TOKEN`, `SPEECH_PROVIDER`, `DOMAIN`, `NEXT_PUBLIC_API_URL`).
2. Start the production stack with Caddy TLS reverse proxy:
   ```bash
   ./infra/deploy.sh
   ```
   Caddy serves:
   - `https://$DOMAIN/api/*`, `/swagger-ui*` -> `core-service:8080`
   - `https://$DOMAIN/*` -> `frontend:3000`
3. Ingest all scheme PDFs:
   ```bash
   docker compose -f infra/docker-compose.prod.yml exec ai-service python scripts/ingest_all.py
   ```

## Option B: Split Cloud Hosting (Free / Low-Cost Tier)
- **Frontend (`frontend/`)**: Deploy on Vercel with `NEXT_PUBLIC_API_URL` pointing to the `core-service` HTTPS URL.
- **Database**: Neon or Supabase PostgreSQL 16 with `pgvector` extension enabled (`CREATE EXTENSION IF NOT EXISTS vector;`), plus Upstash Redis.
- **Backends (`core-service` & `ai-service`)**: Deploy Dockerfiles from `core-service/Dockerfile` and `ai-service/Dockerfile` on Render, Railway, or Fly.io (note `ai-service` requires ~1.5–2 GB RAM for `multilingual-e5-small` PyTorch inference).
