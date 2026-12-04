import httpx

from app.chat.language import detect_language
from app.core.config import get_settings
from app.llm.provider import get_llm_provider
from app.retrieval.hybrid import hybrid_search


def evaluate_via_core_service(profile: dict) -> dict:
    settings = get_settings()
    headers = {"X-Internal-API-Key": settings.internal_api_key}
    with httpx.Client(timeout=15.0) as client:
        resp = client.post(
            f"{settings.core_service_url}/internal/eligibility/evaluate",
            json=profile,
            headers=headers,
        )
        resp.raise_for_status()
        return resp.json()


def _filter_relevant_chunks(
    raw_chunks: list[dict],
    eligibility: list[dict],
    message: str,
    limit: int = 5,
) -> list[dict]:
    """Filter citations so only ELIGIBLE or NEED_INFO scheme chunks (never NOT_ELIGIBLE) appear."""
    status_by_slug = {e.get("slug"): e.get("status") for e in eligibility if e.get("slug")}
    low_msg = message.lower()

    eligible_chunks: list[dict] = []
    need_info_chunks: list[dict] = []
    explicit_chunks: list[dict] = []
    seen_files: set[str] = set()

    for ch in raw_chunks:
        slug = ch.get("slug")
        src = ch.get("source_file") or ""
        # Skip duplicate scanned sample file if canonical PDF is present
        if "scanned-sample" in src and any(c.get("slug") == slug and "scanned-sample" not in (c.get("source_file") or "") for c in raw_chunks):
            continue
        key = f"{src}:{ch.get('page')}"
        if key in seen_files:
            continue
        seen_files.add(key)

        status = status_by_slug.get(slug)
        if status == "ELIGIBLE":
            eligible_chunks.append(ch)
        elif status == "NEED_INFO":
            need_info_chunks.append(ch)
        elif slug and slug.replace("-", " ") in low_msg:
            explicit_chunks.append(ch)

    ranked = eligible_chunks + need_info_chunks
    if not ranked:
        ranked = explicit_chunks
    return ranked[:limit]


def process_chat_message(
    message: str,
    preferred_lang: str = "en",
    stored_profile: dict | None = None,
    history: list[dict] | None = None,
) -> dict:
    # Step 3: Detect language from Unicode script ranges
    lang = detect_language(message, fallback=preferred_lang)

    # Step 4: Extract structured profile facts & merge into profile
    llm = get_llm_provider()
    existing = dict(stored_profile or {})
    extracted = llm.extract_profile(message, existing)
    merged_profile = {**existing, **extracted}

    # Step 5: Deterministic rule engine evaluation in core-service
    eval_payload = evaluate_via_core_service(merged_profile)
    eligibility = eval_payload.get("results", [])
    next_question = eval_payload.get("nextQuestion")

    # Step 6 & 7: Hybrid retrieval + citation filtering + grounded answer synthesis
    chunks = hybrid_search(message, limit=12)
    raw_chunk_dicts = [
        {
            "chunk_id": c.chunk_id,
            "scheme_id": c.scheme_id,
            "slug": c.slug,
            "source_file": c.source_file,
            "page": c.page,
            "section": c.section,
            "lang": c.lang,
            "content": c.content,
            "score": c.score,
        }
        for c in chunks
    ]
    chunk_dicts = _filter_relevant_chunks(raw_chunk_dicts, eligibility, message, limit=5)

    need_info_count = sum(1 for item in eligibility if item.get("status") == "NEED_INFO")
    active_next_q = next_question if (need_info_count >= 1 and next_question) else None

    answer = llm.generate_answer(
        message=message,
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
        "eligibility": eligibility,
        "next_question": active_next_q,
        "sources": [
            {
                "source_file": c["source_file"],
                "page": c["page"],
                "section": c["section"],
                "slug": c["slug"],
                "score": c["score"],
            }
            for c in chunk_dicts
        ],
        "answer": answer,
    }
