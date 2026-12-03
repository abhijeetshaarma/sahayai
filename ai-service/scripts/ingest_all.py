"""Ingest all scheme PDFs from data/raw_pdfs into PostgreSQL document_chunks."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.core.config import get_settings  # noqa: E402
from app.core.db import get_connection  # noqa: E402
from app.ingestion.pipeline import ingest_pdf  # noqa: E402


def main() -> None:
    settings = get_settings()
    pdf_dir = Path(settings.raw_pdfs_dir)
    if not pdf_dir.exists():
        pdf_dir = ROOT.parent / "data" / "raw_pdfs"

    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT slug, id::text FROM schemes")
            slug_to_id = {row[0]: row[1] for row in cur.fetchall()}

    pdfs = sorted(pdf_dir.glob("*.pdf"))
    print(f"Found {len(pdfs)} PDFs in {pdf_dir}")
    total_chunks = 0
    for pdf in pdfs:
        stem = pdf.stem.replace("-scanned-sample", "")
        scheme_id = slug_to_id.get(pdf.stem) or slug_to_id.get(stem)
        res = ingest_pdf(pdf, scheme_id)
        total_chunks += res["chunks_created"]
        print(f"  Ingested {pdf.name} -> {res['chunks_created']} chunks (scheme_id={scheme_id})")
    print(f"Done. Total chunks created: {total_chunks}")


if __name__ == "__main__":
    main()
