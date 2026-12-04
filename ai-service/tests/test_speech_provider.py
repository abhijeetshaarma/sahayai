from fastapi.testclient import TestClient

from app.main import app
from app.speech.provider import BrowserFallbackSpeechProvider, CloudSpeechProvider


def test_browser_speech_provider_defaults():
    provider = BrowserFallbackSpeechProvider()
    caps = provider.capabilities()
    assert caps["provider"] == "browser"
    assert caps["cloud_configured"] is False
    assert caps["supported_locales"]["or"] == "or-IN"

    synth = provider.synthesize("Namaskar", lang="or")
    assert synth["locale"] == "or-IN"
    assert synth["audio_base64"] is None


def test_cloud_speech_provider_falls_back_when_unconfigured():
    provider = CloudSpeechProvider("bhashini", "", "")
    res = provider.transcribe(b"audio", lang="hi")
    assert res["mode"] == "client_web_speech"
    assert res["locale"] == "hi-IN"


def test_speech_capabilities_endpoint():
    client = TestClient(app)
    resp = client.get("/speech/capabilities")
    assert resp.status_code == 200
    body = resp.json()
    assert body["supported_locales"]["hi"] == "hi-IN"
