# SahayAI Architecture

## System Overview

SahayAI uses a two-backend microservice architecture separating deterministic, transactional business logic (`core-service`) from AI/ML retrieval and NLP orchestration (`ai-service`), backed by PostgreSQL 16 + `pgvector` and Redis 7.

```text
[ Browser: Next.js 15 + PWA (23 Languages: EN + 22 Eighth Schedule | WCAG 2.2 Light/Dark) ]
          |  HTTPS (Guest Mode or JWT Bearer + Security Headers)
          v
[ core-service: Spring Boot 3 (Java 21) ] <-----> [ PostgreSQL 16 + pgvector ]
  - Auth (JWT + Refresh, BCrypt, RBAC)                   ^
  - Citizen Profiles (19 validated fields)               |
  - Pan-India Scheme Catalog (135 schemes, 36 States/UTs) |
  - Kleene 3-Valued Rule Engine + Benefit Stacker        |
  - RuleCheckTrace, IntentClassifier & NearMissService   |
  - Guest Eval/Chat, Checklist PDF/Print, Offices (35)   |
  - Versioned Redis Cache (sahayai:catalog:version)      |
          |  Internal REST (X-Internal-API-Key)          |
          v                                              |
[ ai-service: FastAPI (Python 3.12) ] -------------------+
  - Ingestion (PyMuPDF + Tesseract OCR -> 136 PDF chunks)
  - Embeddings (intfloat/multilingual-e5-small, 384-d)
  - Hybrid Retrieval (pgvector HNSW + tsvector GIN + RRF)
  - Multi-Script Unicode Language Detection (23 languages)
  - Profile Extraction, Contradiction Checks & Citations
  - Speech Capabilities (/speech/*) & Eval Runner (eval_runs)
          |
          v
[ LLM Provider (Mock / Gemini / Groq / OpenAI) ]  [ Redis 7: Versioned Cache & Rate Limit ]
```

## 8-Step Chat & Eligibility Flow

1. Browser submits a query in English or any of the 22 Eighth Schedule languages to `core-service` (`POST /api/chat` when signed in, or `POST /api/chat/guest` in privacy-first Guest Mode).
2. `core-service` enforces `RateLimitFilter` + optional JWT authentication, loads any prior citizen context, checks `VersionedCacheService` (`sahayai:chat:v{catalogVersion}:{lang}:{hash}`), and forwards to `ai-service` (`POST /chat`) with `X-Internal-API-Key`.
3. `ai-service` detects Unicode script blocks and explicit language selection across all 23 registered languages (`language.py`, `app/core/languages.py`).
4. `ai-service` extracts structured facts (`occupation`, `course_level="undergraduate"` for college students without assuming `graduate`, multi-script digits, state/district aliases, strict `< X` bounds like `"less than 5 lakhs"` $\rightarrow$ `499999`, and contextual bare follow-up history), sanitizes prompt injections, and runs contradiction detection.
5. `ai-service` calls `core-service` (`POST /internal/eligibility/evaluate`) to run deterministic Kleene 3-valued evaluation across all **96 active schemes**, returning strict `ELIGIBLE` (only when `verifiedConditions == totalConditions`), `NEED_INFO`, or `NOT_ELIGIBLE` statuses, `RuleCheckTrace`, unified ranking (`IntentClassifier`), separated `BenefitStackSummary`, `NearMissInsight` gaps, and `NextQuestionSelector`.
6. `ai-service` performs hybrid retrieval (`pgvector` cosine similarity + `tsvector` GIN fused via RRF) restricted to evaluated `ELIGIBLE` / `NEED_INFO` schemes (verdict-tied backfill + no `NOT_ELIGIBLE` source leakage).
7. `ai-service` synthesizes a concise, grounded Markdown response strictly reflecting deterministic rule verdicts and verified citations (no empty `(Docs: )` or fabricated URLs).
8. `core-service` returns (and persists for authenticated accounts) the response, `RuleCheckTrace`, separated benefits, near-miss insights, and citations to the browser.

## Flyway Migrations (`V1`–`V8`) & Hardening
- **`V1__init.sql`:** Core schema (`users`, `schemes`, `scheme_rules`, `document_chunks` with HNSW & GIN indexes, `conversations`, `messages`, `feedback`, `ingestion_jobs`, `eval_runs`).
- **`V2__offices_and_reminders.sql`:** `office_locations` and `deadline_reminders`.
- **`V3__update_housing_rules.sql`:** `residence_type` & `owns_pucca_house` housing rule refinements.
- **`V4__22_languages_and_pan_india.sql`:** `supported_languages` (`en` + 22 scheduled) and Pan-India indexes.
- **`V5__saved_shortlist.sql`:** Authenticated `saved_shortlists` persistence.
- **`V6__correctness_trust_and_novelty.sql`:** `last_verified`, `source_circular`, `scheme_error_reports`, `application_trackers`, `household_members`, and audited AB-PMJAY / PM-Vidyalaxmi / NSP / maternity rules.
- **`V7__tracker_statuses_and_polish.sql`:** Expanded `application_trackers` lifecycle states (`SAVED`, `PREPARING_DOCS`, `APPLIED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`).
- **`V8__expand_central_and_odisha_source_circulars.sql`:** Updated circular provenance metadata across expanded Central & Odisha flagship schemes.
