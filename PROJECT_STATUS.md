# SahayAI — Project Status

**Last Updated:** 2026-12-04  
**Repository:** `https://github.com/abhijeetshaarma/sahayai` (`abhijeetshaarma01@gmail.com`)  
**Current Phase:** Local Stack Running & Verified End-to-End

## Running Localhost Services
- **Frontend (Next.js 15):** `http://localhost:3000`
- **Core Service (Spring Boot 3):** `http://localhost:8080` (`Swagger UI`: `http://localhost:8080/swagger-ui.html`)
- **AI Service (FastAPI):** `http://localhost:8000` (`OpenAPI`: `http://localhost:8000/docs`)
- **PostgreSQL 16 + pgvector:** `localhost:5433` (`sahayai-db`, 1 Flyway migration, 36 schemes, 36 rules, 37 document chunks)
- **Redis 7:** `localhost:6380` (`sahayai-redis`)

## Key Fixes & Improvements
- Replaced JPQL nullable filter query in `SchemeRepository` / `SchemeService` with JPA `Specification<Scheme>` to fix a Hibernate 6 `lower(bytea)` error on `GET /api/schemes` when optional filters (`category`, `level`, `state`) are omitted, and added `/api/schemes` coverage to `CoreServiceIntegrationIT`.

## Optional Next Steps
- Set `LLM_PROVIDER` (`gemini` / `groq` / `openai`) and `LLM_API_KEY` in `.env` to enable live external LLM responses instead of the offline `mock` grounded synthesizer.
- Choose and authorize a cloud/VPS target from [docs/deployment.md](docs/deployment.md) for public deployment.
