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

    # Step 6 & 7: Hybrid retrieval + grounded answer generation with citations
    chunks = hybrid_search(message, limit=5)
    chunk_dicts = [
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

    need_info_count = sum(1 for item in eligibility if item.get("status") == "NEED_INFO")
    active_next_q = next_question if (need_info_count >= 3 and next_question) else None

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
