# Troubleshooting

## 1. Port `5432` or `6379` Already Allocated
Set `DB_HOST_PORT=5433` and `REDIS_HOST_PORT=6380` in `.env` and update `DATABASE_URL` / `REDIS_URL` / `application-dev.yml` accordingly.

## 2. Testcontainers `Status 400` on Docker Desktop 29+
Ensure `core-service/src/test/resources/docker-java.properties` contains `api.version=1.44` so `docker-java` negotiates a supported API version with modern Docker daemons.

## 3. Maven Uses Wrong JDK Version
If multiple JDKs are installed, set `JAVA_HOME` to JDK 21 before running `mvn verify`.

## 4. Poor Vector Search Recall on Multilingual Queries
Verify `app/ingestion/embed.py` prepends `"passage: "` to document chunks and `"query: "` to search queries for `intfloat/multilingual-e5-small`.

## 5. Deadline Reminders Show `LOCAL_OUTBOX` Instead of Sending Real Email
Leave `SMTP_HOST` empty for safe local simulation. To send real emails, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` in `.env`.

## 6. Odia Voice Synthesis Unavailable in Browser
Some OS/browser environments do not ship an `or-IN` TTS voice pack; SahayAI automatically notifies the user and falls back gracefully without blocking text output.

## 7. Windows `psycopg_binary` Blocked by Application Control
If Windows Application Control blocks `_psycopg*.pyd`, run `ai-service` with `PSYCOPG_IMPL=python` and add an installed PostgreSQL `bin` directory containing `libpq.dll` (for example `C:\Program Files\PostgreSQL\18\bin`) to `PATH`.
