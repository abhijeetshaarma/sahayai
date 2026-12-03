from app.chat import orchestrator
from app.retrieval.hybrid import RetrievedChunk


def test_chat_orchestrator_extracts_profile_evaluates_rules_and_cites_sources(monkeypatch):
    monkeypatch.setattr(
        orchestrator,
        "evaluate_via_core_service",
        lambda profile: {
            "results": [
                {
                    "slug": "pm-kisan",
                    "name": {"en": "PM-KISAN", "hi": "पीएम-किसान", "or": "PM-KISAN"},
                    "benefits": {"en": "Rs 6,000/year"},
                    "documentsRequired": ["Aadhaar Card"],
                    "status": "ELIGIBLE",
                    "missingFields": [],
                    "reasons": [],
                },
                {"slug": "s2", "status": "NEED_INFO", "missingFields": ["annual_income"]},
                {"slug": "s3", "status": "NEED_INFO", "missingFields": ["annual_income"]},
                {"slug": "s4", "status": "NEED_INFO", "missingFields": ["annual_income"]},
            ],
            "nextQuestion": {"field": "annual_income", "schemesUnlocked": 3},
        },
    )
    monkeypatch.setattr(
        orchestrator,
        "hybrid_search",
        lambda q, limit=5: [
            RetrievedChunk(
                chunk_id=1,
                scheme_id="id-1",
                slug="pm-kisan",
                scheme_name={"en": "PM-KISAN"},
                source_file="pm-kisan.pdf",
                page=1,
                section="Benefits",
                lang="en",
                content="PM-KISAN provides Rs 6000 per year to landholding farmers.",
                score=0.91,
            )
        ],
    )

    resp = orchestrator.process_chat_message(
        message="I am a farmer in Odisha with 2 acres of land",
        preferred_lang="en",
        stored_profile={},
    )
    assert resp["lang"] == "en"
    assert resp["extracted_profile"]["occupation"] == "farmer"
    assert resp["extracted_profile"]["land_acres"] == 2.0
    assert resp["extracted_profile"]["state"] == "Odisha"
    assert resp["next_question"]["field"] == "annual_income"
    assert len(resp["sources"]) == 1
    assert resp["sources"][0]["source_file"] == "pm-kisan.pdf"
    assert "PM-KISAN" in resp["answer"]
