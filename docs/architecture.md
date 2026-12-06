# SahayAI Architecture

## System Overview

SahayAI uses a two-backend microservice architecture separating deterministic, transactional business logic (`core-service`) from AI/ML retrieval and LLM orchestration (`ai-service`), backed by a unified PostgreSQL 16 + `pgvector` database and Redis 7 cache/rate limiter.

```text
[ Browser: Next.js 15 + PWA (EN / HI / OR) ]
          |  HTTPS (JWT + Security Headers)
          v
[ core-service: Spring Boot 3 (Java 21) ] <-----> [ PostgreSQL 16 + pgvector ]
  - Auth (JWT + Refresh, BCrypt, RBAC)                   ^
  - Citizen Profiles (13 validated fields)               |
  - Scheme Catalog & Seed Loader (36 schemes)            |
  - Kleene 3-Valued Rule Engine (Composite/Strategy)     |
  - Next-Question Selector (Info Gain)                   |
  - Admin CRUD, PDF Guard, Feedback, Checklist PDF       |
  - Versioned Redis Cache & Rate Limiter                 |
          |  Internal REST (X-Internal-API-Key)          |
          v                                              |
[ ai-service: FastAPI (Python 3.12) ] -------------------+
  - Ingestion (PyMuPDF + Tesseract OCR eng/hin/ori)
  - Embeddings (multilingual-e5-small, 384-d)
  - Hybrid Retrieval (pgvector HNSW + tsvector GIN + RRF)
  - Unicode Language Detection (EN / HI / OR + Indic digits)
  - Profile Extraction & Grounded Answer Generation
  - Speech Provider Abstraction & Evaluation Harness (eval_runs)
          |
          v
[ LLM Provider (Mock / Gemini / Groq / OpenAI) ]  [ Redis 7: Versioned Cache & Rate Limit ]
```

## 8-Step Chat Message Flow

1. Browser submits a message in English, Hindi, or Odia to `core-service` (`POST /api/chat`) with a JWT Bearer token (or clicks a localized follow-up quick-reply chip).
2. `core-service` verifies the JWT, applies `RateLimitFilter`, loads the user's stored profile and recent conversation history, checks `VersionedCacheService` (`sahayai:chat:v{catalogVersion}:{lang}:{hash}`), and on cache miss forwards the payload to `ai-service` (`POST /chat`) with `X-Internal-API-Key`.
3. `ai-service` detects the language using Unicode ranges (`U+0B00–U+0B7F` Odia, `U+0900–U+097F` Hindi, fallback `preferred_lang`/`en`).
4. `ai-service` extracts structured profile facts from the message (normalizing Devanagari/Odia numerals, district aliases, negations, and strict upper-bound income expressions like `< 5 lakhs` -> `499999`, plus contextual bare follow-up resolution from `history`) and merges them into the user's profile.
5. `ai-service` calls `core-service` (`POST /internal/eligibility/evaluate`) with the merged profile and receives deterministic `ELIGIBLE`, `NOT_ELIGIBLE`, or `NEED_INFO` statuses, missing fields, failure reasons, and the highest-impact `nextQuestion` across all active schemes.
6. `ai-service` runs hybrid retrieval (`pgvector` cosine similarity + `tsvector` keyword search fused via RRF) and filters retrieved chunks to `ELIGIBLE` / `NEED_INFO` schemes only (never citing `NOT_ELIGIBLE` schemes).
7. `ai-service` generates a grounded Markdown response in `en`, `hi`, or `or` reporting only deterministic rule engine statuses, retrieved context, and optional next question.
8. `core-service` persists the merged profile, user & assistant messages, citations (`sources` JSONB), and latency (`latency_ms`) in PostgreSQL and returns the response to the browser.

## Deterministic Rule Engine (Composite / Strategy Pattern)

Eligibility is **never** decided by the LLM. Each scheme's eligibility rule is stored as a JSON tree in `scheme_rules.rule` and evaluated via Kleene three-valued logic (`TRUE`, `FALSE`, `UNKNOWN`):

- `RuleNode` interface: `evaluate(Map<String, Object> profile)`
- Leaf: `ConditionNode` supporting `eq`, `ne`, `lt`, `lte`, `gt`, `gte`, `in`, `not_in`, `between`, `exists`
- Combinators: `AllNode` (`all`), `AnyNode` (`any`), `NotNode` (`not`)
- `NotNode` (`not`): flips `TRUE` <-> `FALSE`, keeps `UNKNOWN` as `UNKNOWN`
- Missing profile fields evaluate to `UNKNOWN`, ensuring citizens are asked targeted follow-up questions rather than falsely disqualified.

## Migrations, Stretch Extensions & Hardening

- **Flyway Migrations:** `V1__init.sql` (core schema + `pgvector` HNSW & `tsvector` GIN indexes), `V2__offices_and_reminders.sql` (`office_locations`, `deadline_reminders`), and `V3__update_housing_rules.sql` (`residence_type` & `owns_pucca_house` PMAY-U/PMAY-G rules).
- **Versioned Redis Cache:** `VersionedCacheService` caches paginated scheme lists, rule engine evaluations, and repeat AI chat payloads under monotonic `sahayai:catalog:version` keys that bump automatically on admin CRUD/upload/reindex mutations.
- **Security & Rate Limiting:** `RateLimitFilter` enforces `30 req/min` on login/register and `120 req/min` on chat/evaluate (`X-RateLimit-*` + `Retry-After`), `SecurityConfig` sets `X-Frame-Options: DENY` / `nosniff` / `Referrer-Policy`, `AdminController` validates `%PDF-` magic headers, and `ai-service` enforces `hmac.compare_digest` internal key checks.
- **Stretch Capabilities:** Nearest CSC/office finder (`/offices`, Haversine distance + Leaflet), deadline email reminders (`/api/reminders` + `ReminderDispatcher`), WhatsApp/SMS webhook (`/api/webhooks/messaging`), voice I/O abstraction (`/speech/*`), and PWA offline mode (`/manifest.json`, `/sw.js`).
