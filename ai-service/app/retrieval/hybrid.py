from dataclasses import dataclass

from app.core.db import get_connection
from app.ingestion.embed import embed_query


@dataclass
class RetrievedChunk:
    chunk_id: int
    scheme_id: str | None
    slug: str | None
    scheme_name: dict | None
    source_file: str
    page: int | None
    section: str | None
    lang: str | None
    content: str
    score: float


def vector_search(query: str, limit: int = 5) -> list[RetrievedChunk]:
    """Plain cosine vector search against document_chunks (used for retrieval sanity checks)."""
    query_vec = embed_query(query)
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT dc.id, dc.scheme_id::text, s.slug, s.name, dc.source_file, dc.page, dc.section, dc.lang,
                       dc.content, 1 - (dc.embedding <=> %s::vector) AS similarity
                FROM document_chunks dc
                LEFT JOIN schemes s ON s.id = dc.scheme_id
                WHERE dc.embedding IS NOT NULL
                ORDER BY dc.embedding <=> %s::vector
                LIMIT %s
                """,
                (query_vec, query_vec, limit),
            )
            rows = cur.fetchall()
    return [
        RetrievedChunk(
            chunk_id=r[0],
            scheme_id=r[1],
            slug=r[2],
            scheme_name=r[3],
            source_file=r[4],
            page=r[5],
            section=r[6],
            lang=r[7],
            content=r[8],
            score=float(r[9]),
        )
        for r in rows
    ]


def hybrid_search(query: str, limit: int = 6, rrf_k: int = 60) -> list[RetrievedChunk]:
    """Hybrid pgvector cosine + PostgreSQL tsvector full-text search combined via RRF."""
    query_vec = embed_query(query)
    candidate_limit = max(limit * 3, 15)

    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT dc.id, dc.scheme_id::text, s.slug, s.name, dc.source_file, dc.page, dc.section, dc.lang,
                       dc.content
                FROM document_chunks dc
                LEFT JOIN schemes s ON s.id = dc.scheme_id
                WHERE dc.embedding IS NOT NULL
                ORDER BY dc.embedding <=> %s::vector
                LIMIT %s
                """,
                (query_vec, candidate_limit),
            )
            vec_rows = cur.fetchall()

            cur.execute(
                """
                SELECT dc.id, dc.scheme_id::text, s.slug, s.name, dc.source_file, dc.page, dc.section, dc.lang,
                       dc.content
                FROM document_chunks dc
                LEFT JOIN schemes s ON s.id = dc.scheme_id
                WHERE dc.tsv @@ plainto_tsquery('simple', %s)
                ORDER BY ts_rank(dc.tsv, plainto_tsquery('simple', %s)) DESC
                LIMIT %s
                """,
                (query, query, candidate_limit),
            )
            fts_rows = cur.fetchall()

    scores: dict[int, float] = {}
    items: dict[int, tuple] = {}

    for rank, row in enumerate(vec_rows, start=1):
        cid = row[0]
        items[cid] = row
        scores[cid] = scores.get(cid, 0.0) + 1.0 / (rrf_k + rank)

    for rank, row in enumerate(fts_rows, start=1):
        cid = row[0]
        items[cid] = row
        scores[cid] = scores.get(cid, 0.0) + 1.0 / (rrf_k + rank)

    ranked_ids = sorted(scores.keys(), key=lambda cid: scores[cid], reverse=True)[:limit]
    return [
        RetrievedChunk(
            chunk_id=items[cid][0],
            scheme_id=items[cid][1],
            slug=items[cid][2],
            scheme_name=items[cid][3],
            source_file=items[cid][4],
            page=items[cid][5],
            section=items[cid][6],
            lang=items[cid][7],
            content=items[cid][8],
            score=round(scores[cid], 6),
        )
        for cid in ranked_ids
    ]


def fetch_chunks_for_slugs(slugs: list[str], limit_per_slug: int = 1) -> list[RetrievedChunk]:
    """Fetch authoritative PDF chunks directly for evaluated top schemes when vector hits omit them."""
    if not slugs:
        return []
    clean_slugs = [s for s in slugs if s]
    if not clean_slugs:
        return []
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT dc.id, dc.scheme_id::text, s.slug, s.name, dc.source_file, dc.page, dc.section, dc.lang,
                       dc.content
                FROM document_chunks dc
                JOIN schemes s ON s.id = dc.scheme_id
                WHERE s.slug = ANY(%s)
                  AND dc.source_file NOT ILIKE '%%scanned-sample%%'
                ORDER BY dc.page NULLS LAST, dc.id ASC
                """,
                (clean_slugs,),
            )
            rows = cur.fetchall()
    by_slug: dict[str, list[RetrievedChunk]] = {}
    for r in rows:
        sl = r[2]
        bucket = by_slug.setdefault(sl, [])
        if len(bucket) < limit_per_slug:
            bucket.append(
                RetrievedChunk(
                    chunk_id=r[0],
                    scheme_id=r[1],
                    slug=sl,
                    scheme_name=r[3],
                    source_file=r[4],
                    page=r[5],
                    section=r[6],
                    lang=r[7],
                    content=r[8],
                    score=1.0,
                )
            )
    ordered: list[RetrievedChunk] = []
    for sl in clean_slugs:
        ordered.extend(by_slug.get(sl, []))
    return ordered
