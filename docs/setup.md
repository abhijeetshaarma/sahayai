# Local Setup Guide

## Prerequisites
- Java 21 (LTS) & Maven 3.9+
- Python 3.11 or 3.12 (with PostgreSQL `libpq` runtime on Windows `PATH`, e.g., `C:\Program Files\PostgreSQL\18\bin`, or `PSYCOPG_IMPL=python`)
- Node.js 20 or 22 LTS
- Docker & Docker Compose
- Tesseract OCR 5.x (`eng`, `hin`, `ori` tessdata)

## Step-by-Step
1. `cp .env.example .env`
2. `docker compose up -d db redis`
3. Start `core-service`:
   ```bash
   cd core-service
   mvn spring-boot:run
   ```
4. Prepare & run `ai-service`:
   ```bash
   cd ai-service
   python -m venv .venv
   # Windows: .venv\Scripts\activate | Linux/macOS: source .venv/bin/activate
   pip install -r requirements.txt
   python scripts/ingest_all.py
   python scripts/run_eval.py
   uvicorn app.main:app --reload --port 8000
   ```
5. Start `frontend`:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
Open `http://localhost:3000` (PWA-enabled UI), `http://localhost:3000/offices` (Pan-India CSC/office map), `http://localhost:3000/how-we-decided` (Transparency & Evaluation report), `http://localhost:8080/swagger-ui.html`, and `http://localhost:8000/docs`. Flyway automatically applies `V1`–`V8` migrations and seeds **96 schemes** (`data/schemes_seed.json`) and **35 offices** (`data/offices_seed.json`) in `dev` profile.
