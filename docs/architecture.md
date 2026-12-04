# SahayAI Architecture

## System Overview

SahayAI uses a two-backend microservice architecture separating deterministic, transactional business logic (`core-service`) from AI/ML retrieval and LLM orchestration (`ai-service`), backed by a unified PostgreSQL 16 + `pgvector` database and Redis 7 cache.

```text
[ Browser: Next.js (EN / HI / OR) ]
          |  HTTPS (JWT)
          v
[ core-service: Spring Boot 3 (Java 21) ] <-----> [ PostgreSQL 16 + pgvector ]
  - Auth (JWT + Refresh, BCrypt, RBAC)                   ^
  - Citizen Profiles (11 fixed fields)                   |
  - Scheme Catalog & Seed Loader                         |
  - Kleene 3-Valued Rule Engine (Composite/Strategy)     |
  - Next-Question Selector (Info Gain)                   |
  - Admin CRUD, Feedback, Document Checklist PDF         |
          |  Internal REST (X-Internal-API-Key)          |
          v                                              |
[ ai-service: FastAPI (Python 3.12) ] -------------------+
  - Ingestion (PyMuPDF + Tesseract OCR eng/hin/ori)
  - Embeddings (multilingual-e5-small, 384-d)
  - Hybrid Retrieval (pgvector HNSW + tsvector GIN + RRF)
  - Unicode Language Detection (EN / HI / OR)
  - Profile Extraction & Grounded Answer Generation
  - Evaluation Harness (eval_runs)
          |
          v
[ External LLM API (Gemini / Groq / OpenAI) ]    [ Redis 7: Cache & Rate Limiting ]
```

## 8-Step Chat Message Flow

1. Browser submits a message in English, Hindi, or Odia to `core-service` (`POST /api/chat`) with a JWT Bearer token.
2. `core-service` verifies the JWT, loads the user's stored profile and conversation history, and forwards the request to `ai-service` (`POST /chat`) with `X-Internal-API-Key`.
3. `ai-service` detects the script language using Unicode ranges:
   - Odia: `U+0B00–U+0B7F`
   - Devanagari (Hindi): `U+0900–U+097F`
   - English / default otherwise
4. `ai-service` extracts structured profile facts from the message via the LLM provider (with regex/heuristic fallback) and merges them into the user's profile.
5. `ai-service` calls `core-service` (`POST /internal/eligibility/evaluate`) with the merged profile and receives deterministic `ELIGIBLE`, `NOT_ELIGIBLE`, or `NEED_INFO` statuses plus missing fields and failure reasons per active scheme.
6. If many schemes remain `NEED_INFO` and a high-impact missing field exists, `ai-service` uses `core-service`'s Next-Question Selector (`POST /internal/eligibility/next-question`) to ask for the single missing field that unlocks the most `NEED_INFO` schemes (tie-broken by field priority).
7. Otherwise (and alongside matched schemes), `ai-service` runs hybrid retrieval (`pgvector` cosine similarity + `tsvector` keyword search fused via RRF), constructs a grounded prompt containing the deterministic rule engine outputs and retrieved document chunks, and generates a cited explanation in the user's language.
8. `core-service` persists the merged profile, user & assistant messages, citations (`sources` JSONB), and latency (`latency_ms`) in PostgreSQL and returns the response to the browser.

## Deterministic Rule Engine (Composite / Strategy Pattern)

Eligibility is **never** decided by the LLM. Each scheme's eligibility rule is stored as a JSON tree in `scheme_rules.rule` and evaluated via Kleene three-valued logic (`TRUE`, `FALSE`, `UNKNOWN`):

- `RuleNode` interface: `evaluate(Map<String, Object> profile)`
- Leaf: `ConditionNode` supporting `eq`, `ne`, `lt`, `lte`, `gt`, `gte`, `in`, `not_in`, `between`, `exists`
- Combinators: `AllNode` (`all`), `AnyNode` (`any`), `NotNode` (`not`)
- `NotNode` (`not`): flips `TRUE` <-> `FALSE`, keeps `UNKNOWN` as `UNKNOWN`
- Missing profile fields evaluate to `UNKNOWN`, ensuring citizens are asked targeted follow-up questions rather than falsely disqualified.

## Phase 5 Stretch Extensions (`V2__offices_and_reminders.sql`)

- **Nearest Office Finder:** `office_locations` seeded from `data/offices_seed.json`; `GET /api/offices` computes Haversine distances when `lat`/`lng` are supplied and renders interactive Leaflet pins on `/offices` and in scheme drawers.
- **Deadline Reminders:** `deadline_reminders` managed via `/api/reminders` and dispatched by `ReminderDispatcher` (`@Scheduled`) via SMTP or safe Local Outbox fallback.
- **Messaging Webhook:** `/api/webhooks/messaging` accepts Meta Cloud API JSON or Twilio form-urlencoded payloads and invokes `ChatService` + the deterministic rule engine.
- **Speech & PWA:** `ai-service/app/speech/` provides `BrowserFallbackSpeechProvider` and `CloudSpeechProvider`; Next.js registers `/sw.js` and `manifest.json` for offline scheme/profile caching.
