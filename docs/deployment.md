# SahayAI Deployment & Operations Guide

## Option A: Full Docker Compose (Single-VM Production with Caddy TLS)
1. Copy `.env.example` to `.env` and replace all placeholder secrets:
   - Required: `POSTGRES_PASSWORD`, `JWT_SECRET` ($\ge 32$ chars), `INTERNAL_API_KEY`, `ADMIN_BOOTSTRAP_PASSWORD`, `DOMAIN`, `NEXT_PUBLIC_API_URL`, `CORS_ALLOWED_ORIGINS`.
   - Optional integrations: `LLM_PROVIDER` (`mock` | `gemini` | `groq` | `openai`), `LLM_API_KEY`, `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS`, `WHATSAPP_VERIFY_TOKEN`, `SPEECH_PROVIDER`.
   - Tip: When deploying behind Caddy on `https://$DOMAIN`, set `NEXT_PUBLIC_API_URL=https://$DOMAIN` and `CORS_ALLOWED_ORIGINS=https://$DOMAIN` so frontend and `/api/*` share the same HTTPS origin.
2. Validate and start the production stack:
   ```bash
   ./infra/deploy.sh
   ```
   Caddy serves:
   - `https://$DOMAIN/api/*`, `/swagger-ui*`, `/v3/api-docs*` $\rightarrow$ `core-service:8080`
   - `https://$DOMAIN/*` $\rightarrow$ `frontend:3000`
3. Ingest all scheme PDFs and run the evaluation harness:
   ```bash
   docker compose -f infra/docker-compose.prod.yml exec -T ai-service python scripts/ingest_all.py
   docker compose -f infra/docker-compose.prod.yml exec -T ai-service python scripts/run_eval.py
   ```

## Option B: Split Cloud Hosting (Free / Low-Cost Tier)
- **Frontend (`frontend/`)**: Deploy on Vercel with `NEXT_PUBLIC_API_URL` pointing to the `core-service` HTTPS URL.
- **Database**: Neon or Supabase PostgreSQL 16 with `pgvector` extension enabled (`CREATE EXTENSION IF NOT EXISTS vector;`), plus Upstash Redis.
- **Backends (`core-service` & `ai-service`)**: Deploy Dockerfiles from `core-service/Dockerfile` and `ai-service/Dockerfile` on Render, Railway, or Fly.io (note `ai-service` requires ~1.5–2 GB RAM for `multilingual-e5-small` PyTorch inference).
