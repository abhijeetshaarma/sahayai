from functools import lru_cache

from sentence_transformers import SentenceTransformer

from app.core.config import get_settings


@lru_cache(maxsize=1)
def get_embedding_model() -> SentenceTransformer:
    settings = get_settings()
    return SentenceTransformer(settings.embedding_model)


def embed_passages(texts: list[str], batch_size: int = 32) -> list[list[float]]:
    if not texts:
        return []
    model = get_embedding_model()
    prefixed = [f"passage: {t}" for t in texts]
    vectors = model.encode(prefixed, batch_size=batch_size, normalize_embeddings=True, show_progress_bar=False)
    return [vec.tolist() for vec in vectors]


def embed_query(query: str) -> list[float]:
    model = get_embedding_model()
    vector = model.encode(f"query: {query}", normalize_embeddings=True, show_progress_bar=False)
    return vector.tolist()
