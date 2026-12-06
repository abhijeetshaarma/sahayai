from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "postgresql://sahayai:sahayai_dev_pass@localhost:5433/sahayai"
    redis_url: str = "redis://localhost:6380/0"
    core_service_url: str = "http://localhost:8080"
    internal_api_key: str = "sahayai_dev_internal_api_key_2026"
    embedding_model: str = "intfloat/multilingual-e5-small"
    llm_provider: str = "mock"
    llm_api_key: str = ""
    llm_model: str = "gemini-2.0-flash"
    speech_provider: str = "browser"
    speech_api_key: str = ""
    speech_api_url: str = ""
    raw_pdfs_dir: str = "../data/raw_pdfs"
    eval_questions_path: str = "../data/eval_questions.json"
    cors_allowed_origins: str = "http://localhost:3000,http://127.0.0.1:3000,http://localhost:8080"

    model_config = SettingsConfigDict(env_file="../.env", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()
