import json
import uuid
from pathlib import Path

from app.chat.language import detect_language
from app.chat.orchestrator import evaluate_via_core_service
from app.core.config import get_settings
from app.core.db import get_connection
from app.retrieval.hybrid import hybrid_search


def run_evaluation() -> dict:
    settings = get_settings()
    eval_path = Path(settings.eval_questions_path)
    if not eval_path.exists():
        alt = Path("../data/eval_questions.json")
        if alt.exists():
            eval_path = alt
        else:
            raise FileNotFoundError(f"eval_questions.json not found at {eval_path}")

    questions = json.loads(eval_path.read_text(encoding="utf-8"))
    total = len(questions)
    retrieval_hits = 0
    eligibility_hits = 0
    lang_hits = 0
    details = []

    for q in questions:
        detected = detect_language(q["query"])
        if detected == q["lang"]:
            lang_hits += 1

        chunks = hybrid_search(q["query"], limit=5)
        hit_slugs = [c.slug for c in chunks]
        ret_ok = q["expected_slug"] in hit_slugs or any(
            q["expected_slug"] in c.source_file for c in chunks
        )
        if ret_ok:
            retrieval_hits += 1

        eval_resp = evaluate_via_core_service(q.get("profile", {}))
        results_by_slug = {r["slug"]: r["status"] for r in eval_resp.get("results", [])}
        actual_status = results_by_slug.get(q["expected_slug"])
        elig_ok = actual_status == q["expected_status"]
        if elig_ok:
            eligibility_hits += 1

        details.append(
            {
                "id": q["id"],
                "retrieval_top5_hit": ret_ok,
                "eligibility_match": elig_ok,
                "detected_lang": detected,
                "expected_lang": q["lang"],
            }
        )

    metrics = {
        "total_questions": total,
        "retrieval_top5_recall": round(retrieval_hits / total, 4) if total else 0.0,
        "eligibility_accuracy": round(eligibility_hits / total, 4) if total else 0.0,
        "language_detection_accuracy": round(lang_hits / total, 4) if total else 0.0,
        "details": details,
    }
    config = {
        "embedding_model": settings.embedding_model,
        "llm_provider": settings.llm_provider,
    }

    run_id = str(uuid.uuid4())
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO eval_runs (id, config, metrics)
                VALUES (%s, %s::jsonb, %s::jsonb)
                """,
                (run_id, json.dumps(config), json.dumps(metrics)),
            )
        conn.commit()

    return {"id": run_id, "config": config, "metrics": metrics}
