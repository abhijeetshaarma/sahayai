from contextlib import contextmanager
from typing import Iterator

import psycopg
from pgvector.psycopg import register_vector

from app.core.config import get_settings


@contextmanager
def get_connection() -> Iterator[psycopg.Connection]:
    settings = get_settings()
    conn = psycopg.connect(settings.database_url, options="-c client_encoding=UTF8")
    try:
        register_vector(conn)
    except Exception:
        # Vector extension may not exist in bare test DBs before Flyway runs
        pass
    try:
        yield conn
    finally:
        conn.close()
