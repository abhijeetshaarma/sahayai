from pathlib import Path

from app.ingestion import pipeline


class _FakeCursor:
    def __init__(self, store: list[dict], jobs: dict):
        self.store = store
        self.jobs = jobs

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def execute(self, sql: str, params=()):
        q = " ".join(sql.split()).upper()
        if q.startswith("INSERT INTO INGESTION_JOBS"):
            job_id, file_name, scheme_id = params
            self.jobs[job_id] = {"file_name": file_name, "scheme_id": scheme_id, "status": "RUNNING", "chunks_created": 0}
        elif q.startswith("UPDATE INGESTION_JOBS"):
            status, chunks_created, error, job_id = params
            self.jobs[job_id].update({"status": status, "chunks_created": chunks_created, "error": error})
        elif q.startswith("DELETE FROM DOCUMENT_CHUNKS WHERE SOURCE_FILE"):
            source_file = params[0]
            self.store[:] = [row for row in self.store if row["source_file"] != source_file]
        elif q.startswith("INSERT INTO DOCUMENT_CHUNKS"):
            scheme_id, source_file, page, section, lang, content, vec = params
            self.store.append({
                "scheme_id": scheme_id,
                "source_file": source_file,
                "page": page,
                "section": section,
                "lang": lang,
                "content": content,
                "embedding": vec,
            })


class _FakeConn:
    def __init__(self, store: list[dict], jobs: dict):
        self.store = store
        self.jobs = jobs

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def cursor(self):
        return _FakeCursor(self.store, self.jobs)

    def commit(self):
        pass

    def rollback(self):
        pass


def test_ingesting_twice_is_idempotent(monkeypatch):
    store: list[dict] = []
    jobs: dict = {}

    monkeypatch.setattr(pipeline, "get_connection", lambda: _FakeConn(store, jobs))
    monkeypatch.setattr(pipeline, "embed_passages", lambda texts: [[0.1] * 384 for _ in texts])

    sample = Path(__file__).resolve().parents[2] / "data" / "raw_pdfs" / "pm-kisan.pdf"
    res1 = pipeline.ingest_pdf(sample, scheme_id="11111111-1111-1111-1111-111111111111")
    count_after_first = len(store)

    res2 = pipeline.ingest_pdf(sample, scheme_id="11111111-1111-1111-1111-111111111111")
    count_after_second = len(store)

    assert res1["status"] == "DONE"
    assert res2["status"] == "DONE"
    assert count_after_first > 0
    assert count_after_second == count_after_first
