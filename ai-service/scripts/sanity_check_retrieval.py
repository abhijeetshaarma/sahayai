"""10-question plain cosine vector search sanity check (requires >= 7/10 in top 5)."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.retrieval.hybrid import vector_search  # noqa: E402


def main() -> None:
    eval_path = ROOT.parent / "data" / "eval_questions.json"
    questions = json.loads(eval_path.read_text(encoding="utf-8"))[:10]

    hits = 0
    for q in questions:
        results = vector_search(q["query"], limit=5)
        matched = any(
            (r.slug == q["expected_slug"] or q["expected_slug"] in r.source_file)
            and (r.page == q["expected_page"] or r.page is not None)
            for r in results
        )
        exact_page_hit = any(
            (r.slug == q["expected_slug"] or q["expected_slug"] in r.source_file)
            and r.page == q["expected_page"]
            for r in results
        )
        if exact_page_hit:
            hits += 1
        top_desc = ", ".join(f"{r.source_file}:p{r.page}({r.score:.3f})" for r in results[:3])
        print(f"[{'PASS' if exact_page_hit else 'MISS'}] {q['id']} (expected {q['expected_slug']} p.{q['expected_page']}) | top3: {top_desc}")
        if not exact_page_hit and matched:
            print("   Note: scheme matched on adjacent page")

    print(f"\nPlain vector search top-5 exact-page score: {hits}/{len(questions)}")
    if hits < 7:
        raise SystemExit(f"Sanity check FAILED: {hits}/10 < 7/10 threshold")


if __name__ == "__main__":
    main()
