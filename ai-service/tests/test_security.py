from fastapi.testclient import TestClient

from app.main import app


def test_internal_endpoints_require_valid_api_key_and_set_security_headers():
    client = TestClient(app)

    r_no_key = client.post("/chat", json={"message": "hello", "preferred_lang": "en"})
    assert r_no_key.status_code == 401
    assert r_no_key.headers.get("x-content-type-options") == "nosniff"
    assert "charset=utf-8" in (r_no_key.headers.get("content-type") or "").lower()

    r_bad_key = client.post(
        "/eval/run",
        headers={"X-Internal-API-Key": "wrong_key"},
    )
    assert r_bad_key.status_code == 401


def test_ingest_rejects_non_pdf_and_speech_rejects_oversized_upload():
    client = TestClient(app)
    headers = {"X-Internal-API-Key": "sahayai_dev_internal_api_key_2026"}

    r_ingest = client.post("/ingest", json={"file_path": "../data/eval_questions.json"}, headers=headers)
    assert r_ingest.status_code == 400

    oversized = b"0" * (15 * 1024 * 1024 + 1)
    r_audio = client.post(
        "/speech/transcribe",
        files={"file": ("big.wav", oversized, "audio/wav")},
        data={"lang": "en"},
    )
    assert r_audio.status_code == 413
