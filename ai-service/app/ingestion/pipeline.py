import uuid
from pathlib import Path

from app.core.db import get_connection
from app.ingestion.chunk import chunk_pages
from app.ingestion.clean import clean_pages
from app.ingestion.embed import embed_passages
from app.ingestion.extract import extract_pdf_pages


def _create_job(conn, file_name: str, scheme_id: str | None) -> str:
    job_id = str(uuid.uuid4())
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO ingestion_jobs (id, file_name, scheme_id, status, chunks_created)
            VALUES (%s, %s, %s, 'RUNNING', 0)
            """,
            (job_id, file_name, scheme_id),
        )
    conn.commit()
    return job_id


def _finish_job(conn, job_id: str, status: str, chunks_created: int = 0, error: str | None = None) -> None:
    with conn.cursor() as cur:
        cur.execute(
            """
            UPDATE ingestion_jobs
            SET status = %s, chunks_created = %s, error = %s
            WHERE id = %s
            """,
            (status, chunks_created, error, job_id),
        )
    conn.commit()


def ingest_pdf(file_path: str | Path, scheme_id: str | None = None) -> dict:
    path = Path(file_path)
    source_file = path.name

    with get_connection() as conn:
        job_id = _create_job(conn, source_file, scheme_id)
        try:
            extracted = extract_pdf_pages(path)
            cleaned = clean_pages([(p.page, p.text) for p in extracted])
            chunks = chunk_pages(cleaned, source_file=source_file, scheme_id=scheme_id)
            embeddings = embed_passages([c.content for c in chunks])

            with conn.cursor() as cur:
                # Idempotent: remove prior chunks for the same source file before inserting
                cur.execute("DELETE FROM document_chunks WHERE source_file = %s", (source_file,))
                for chunk, vec in zip(chunks, embeddings):
                    cur.execute(
                        """
                        INSERT INTO document_chunks (scheme_id, source_file, page, section, lang, content, embedding)
                        VALUES (%s, %s, %s, %s, %s, %s, %s)
                        """,
                        (
                            chunk.scheme_id,
                            chunk.source_file,
                            chunk.page,
                            chunk.section,
                            chunk.lang,
                            chunk.content,
                            vec,
                        ),
                    )
            conn.commit()
            _finish_job(conn, job_id, "DONE", chunks_created=len(chunks))
            return {
                "job_id": job_id,
                "file_name": source_file,
                "scheme_id": scheme_id,
                "status": "DONE",
                "chunks_created": len(chunks),
            }
        except Exception as exc:
            conn.rollback()
            _finish_job(conn, job_id, "FAILED", chunks_created=0, error=str(exc))
            raise
