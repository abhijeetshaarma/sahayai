import re

import httpx

from app.chat.language import detect_language
from app.core.config import get_settings
from app.llm.provider import (
    _DIGIT_TRANS,
    FIELD_QUESTIONS,
    detect_profile_contradictions,
    get_llm_provider,
    sanitize_user_message,
)
from app.retrieval.hybrid import fetch_chunks_for_slugs, hybrid_search

_YES_TOKENS = {"yes", "y", "yeah", "yep", "true", "हाँ", "हा", "हां", "ହଁ"}
_NO_TOKENS = {"no", "n", "nope", "false", "नहीं", "ना", "ନା", "ନାହିଁ"}


def _infer_last_asked_field(history: list[dict] | None) -> str | None:
    if not history:
        return None
    for turn in reversed(history):
        if (turn.get("role") or "").upper() != "ASSISTANT":
            continue
        content = turn.get("content") or ""
        for lang_questions in FIELD_QUESTIONS.values():
            for field, prompt in lang_questions.items():
                if prompt in content:
                    return field
        return None
    return None


def _extract_contextual_followup(message: str, history: list[dict] | None) -> dict:
    """Resolve short direct answers (e.g. 'Yes', 'No', '35') using the previous assistant question."""
    asked_field = _infer_last_asked_field(history)
    if not asked_field:
        return {}

    cleaned = message.translate(_DIGIT_TRANS).strip().lower().rstrip(".!?।")
    cleaned_nocomma = re.sub(r"(?<=\d),(?=\d)", "", cleaned)

    if asked_field in ("disability", "owns_pucca_house", "secc_bpl_eligible", "notified_institution", "pregnant_lactating", "ex_servicemen_dependent", "minority_community"):
        if cleaned in _YES_TOKENS:
            return {asked_field: True}
        if cleaned in _NO_TOKENS:
            return {asked_field: False}
    elif asked_field == "age" and re.fullmatch(r"\d{1,3}", cleaned_nocomma):
        age = int(cleaned_nocomma)
        if 1 <= age <= 120:
            return {"age": age}
    elif asked_field == "land_acres" and re.fullmatch(r"\d+(?:\.\d+)?", cleaned_nocomma):
        acres = float(cleaned_nocomma)
        if 0 <= acres <= 1000:
            return {"land_acres": acres}
    elif asked_field == "annual_income" and re.fullmatch(r"\d{3,8}", cleaned_nocomma):
        return {"annual_income": int(cleaned_nocomma)}
    return {}


def evaluate_via_core_service(profile: dict, query: str = "") -> dict:
    settings = get_settings()
    headers = {"X-Internal-API-Key": settings.internal_api_key}
    payload = {"profile": profile, "query": query} if query else profile
    with httpx.Client(timeout=15.0) as client:
        resp = client.post(
            f"{settings.core_service_url}/internal/eligibility/evaluate",
            json=payload,
            headers=headers,
        )
        resp.raise_for_status()
        return resp.json()


def _filter_and_backfill_verdict_chunks(
    raw_chunks: list[dict],
    eligibility: list[dict],
    message: str,
    limit: int = 5,
) -> list[dict]:
    """Tie Official Sources directly to displayed ELIGIBLE / NEED_INFO verdicts and real DB pages."""
    verdict_by_slug = {e.get("slug"): e for e in eligibility if e.get("slug")}

    # Prioritize top ranked ELIGIBLE schemes first, then top NEED_INFO schemes
    top_display = [
        e for e in eligibility if e.get("status") in ("ELIGIBLE", "NEED_INFO")
    ][:8]
    top_slugs = [e["slug"] for e in top_display if e.get("slug")]
    allowed_slug_set = set(top_slugs)

    by_slug: dict[str, dict] = {}
    low_msg = message.lower()
    explicit_chunks: list[dict] = []

    for ch in raw_chunks:
        slug = ch.get("slug")
        src = ch.get("source_file") or ""
        if "scanned-sample" in src and any(
            c.get("slug") == slug and "scanned-sample" not in (c.get("source_file") or "")
            for c in raw_chunks
        ):
            continue
        if slug in allowed_slug_set and slug not in by_slug:
            by_slug[slug] = ch
        elif slug and slug.replace("-", " ") in low_msg:
            v = verdict_by_slug.get(slug)
            if v and v.get("status") != "NOT_ELIGIBLE":
                explicit_chunks.append(ch)

    # Backfill missing top displayed verdicts from authoritative DB chunks (real page/clause, never spoofed)
    missing_top_slugs = [sl for sl in top_slugs[:limit] if sl not in by_slug]
    if missing_top_slugs:
        try:
            fetched = fetch_chunks_for_slugs(missing_top_slugs, limit_per_slug=1)
            for c in fetched:
                if c.slug and c.slug not in by_slug:
                    by_slug[c.slug] = {
                        "chunk_id": c.chunk_id,
                        "scheme_id": c.scheme_id,
                        "slug": c.slug,
                        "scheme_name": c.scheme_name,
                        "source_file": c.source_file,
                        "page": c.page,
                        "section": c.section,
                        "lang": c.lang,
                        "content": c.content,
                        "score": c.score,
                    }
        except Exception:
            pass

    ordered: list[dict] = []
    for sl in top_slugs:
        if sl in by_slug:
            ch = dict(by_slug[sl])
            ev = verdict_by_slug.get(sl) or {}
            ch["verdict_status"] = ev.get("status")
            ch["scheme_name"] = ev.get("name") or ch.get("scheme_name")
            ch["source_url"] = ev.get("sourceUrl") or ev.get("applyUrl")
            ch["last_verified"] = ev.get("lastVerified")
            ordered.append(ch)
            if len(ordered) >= limit:
                break

    if not ordered:
        ordered = explicit_chunks[:limit]
    return ordered[:limit]


def process_chat_message(
    message: str,
    preferred_lang: str = "en",
    stored_profile: dict | None = None,
    history: list[dict] | None = None,
) -> dict:
    clean_message = sanitize_user_message(message) or message

    # Step 3: Detect language from Unicode script ranges
    lang = detect_language(clean_message, fallback=preferred_lang)

    # Step 4: Extract structured profile facts & merge into profile
    llm = get_llm_provider()
    existing = dict(stored_profile or {})
    extracted = llm.extract_profile(clean_message, existing)
    contextual = _extract_contextual_followup(clean_message, history)
    for k, v in contextual.items():
        extracted.setdefault(k, v)
    merged_profile = {**existing, **extracted}

    # Step 5: Deterministic rule engine evaluation with intent ranking in core-service
    eval_payload = evaluate_via_core_service(merged_profile, clean_message)
    eligibility = eval_payload.get("results", [])
    next_question = eval_payload.get("nextQuestion")
    benefit_stack = eval_payload.get("benefitStack")
    near_misses = eval_payload.get("nearMisses") or []
    profile_warnings = eval_payload.get("profileWarnings") or detect_profile_contradictions(merged_profile)

    # Step 6 & 7: Hybrid retrieval + verdict-tied citation filtering/backfill + concise answer synthesis
    chunks = hybrid_search(clean_message, limit=18)
    raw_chunk_dicts = [
        {
            "chunk_id": c.chunk_id,
            "scheme_id": c.scheme_id,
            "slug": c.slug,
            "scheme_name": c.scheme_name,
            "source_file": c.source_file,
            "page": c.page,
            "section": c.section,
            "lang": c.lang,
            "content": c.content,
            "score": c.score,
        }
        for c in chunks
    ]
    chunk_dicts = _filter_and_backfill_verdict_chunks(raw_chunk_dicts, eligibility, clean_message, limit=5)

    need_info_count = sum(1 for item in eligibility if item.get("status") == "NEED_INFO")
    active_next_q = next_question if (need_info_count >= 1 and next_question) else None

    answer = llm.generate_answer(
        message=clean_message,
        lang=lang,
        profile=merged_profile,
        eligibility=eligibility,
        next_question=active_next_q,
        chunks=chunk_dicts,
    )

    return {
        "lang": lang,
        "extracted_profile": extracted,
        "merged_profile": merged_profile,
        "profile_warnings": profile_warnings,
        "eligibility": eligibility,
        "next_question": active_next_q,
        "benefit_stack": benefit_stack,
        "near_misses": near_misses,
        "sources": [
            {
                "source_file": c["source_file"],
                "page": c["page"],
                "section": c["section"],
                "slug": c["slug"],
                "scheme_name": c.get("scheme_name"),
                "verdict_status": c.get("verdict_status"),
                "source_url": c.get("source_url"),
                "last_verified": c.get("last_verified"),
                "score": c["score"],
                "snippet": (c["content"][:400] + "...") if len(c.get("content") or "") > 400 else c.get("content", ""),
            }
            for c in chunk_dicts
        ],
        "answer": answer,
    }
