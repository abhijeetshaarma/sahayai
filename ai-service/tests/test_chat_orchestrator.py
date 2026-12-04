from app.chat import orchestrator
from app.llm.provider import MockProvider, heuristic_extract_profile
from app.retrieval.hybrid import RetrievedChunk


def test_income_extraction_handles_strict_upper_bounds_and_commas():
    assert heuristic_extract_profile("I am a B.Tech student with less than 5 lakhs income")["annual_income"] == 499999
    assert heuristic_extract_profile("Family income under ₹5,00,000")["annual_income"] == 499999
    assert heuristic_extract_profile("Annual income below 2.5 lakh")["annual_income"] == 249999
    assert heuristic_extract_profile("My annual income is 1.2 lakh")["annual_income"] == 120000
    assert heuristic_extract_profile("B.Tech student")["education_level"] == "graduate"


def test_mock_provider_omits_empty_docs_and_duplicate_references():
    provider = MockProvider()
    answer = provider.generate_answer(
        message="student schemes",
        lang="en",
        profile={"occupation": "student"},
        eligibility=[
            {
                "slug": "pm-vidyalaxmi",
                "name": {"en": "PM-Vidyalaxmi"},
                "benefits": {"en": "Education loan support"},
                "documentsRequired": [],
                "status": "ELIGIBLE",
            }
        ],
        next_question={"field": "state", "schemesUnlocked": 2},
        chunks=[{"source_file": "pm-vidyalaxmi.pdf", "page": 1, "content": "Details"}],
    )
    assert "(Docs:" not in answer
    assert "Grounded Official References" not in answer
    assert "**PM-Vidyalaxmi**" in answer
    assert "**Follow-up question**" in answer


def test_chat_orchestrator_filters_not_eligible_citations_and_preserves_utf8(monkeypatch):
    monkeypatch.setattr(
        orchestrator,
        "evaluate_via_core_service",
        lambda profile: {
            "results": [
                {
                    "slug": "pm-vidyalaxmi",
                    "name": {"en": "PM-Vidyalaxmi", "hi": "पीएम-विद्यालक्ष्मी", "or": "ପିଏମ୍-ବିଦ୍ୟାଲକ୍ଷ୍ମୀ"},
                    "benefits": {"en": "Education loan"},
                    "documentsRequired": ["Aadhaar Card"],
                    "status": "ELIGIBLE",
                    "missingFields": [],
                    "reasons": [],
                },
                {"slug": "nsp-post-matric-sc", "status": "NEED_INFO", "missingFields": ["social_category"]},
                {"slug": "pmegp", "status": "NOT_ELIGIBLE", "missingFields": []},
            ],
            "nextQuestion": {"field": "state", "schemesUnlocked": 2},
        },
    )
    monkeypatch.setattr(
        orchestrator,
        "hybrid_search",
        lambda q, limit=12: [
            RetrievedChunk(1, "id-1", "pmegp", {"en": "PMEGP"}, "pmegp.pdf", 1, "General", "en", "PMEGP business", 0.95),
            RetrievedChunk(2, "id-2", "pm-vidyalaxmi", {"en": "PM-Vidyalaxmi"}, "pm-vidyalaxmi.pdf", 1, "General", "en", "PM-Vidyalaxmi student loan", 0.90),
            RetrievedChunk(3, "id-3", "nsp-post-matric-sc", {"en": "NSP SC"}, "nsp-post-matric-sc.pdf", 1, "General", "en", "SC scholarship", 0.85),
        ],
    )

    resp = orchestrator.process_chat_message(
        message="I am a B.Tech student with less than 5 lakhs income",
        preferred_lang="en",
        stored_profile={},
    )
    assert resp["extracted_profile"]["occupation"] == "student"
    assert resp["extracted_profile"]["annual_income"] == 499999
    assert resp["extracted_profile"]["education_level"] == "graduate"
    source_slugs = [s["slug"] for s in resp["sources"]]
    assert "pmegp" not in source_slugs
    assert source_slugs[0] == "pm-vidyalaxmi"
    assert "Grounded Official References" not in resp["answer"]
