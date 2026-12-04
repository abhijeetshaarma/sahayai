import base64
from abc import ABC, abstractmethod

import httpx

from app.core.config import get_settings

LANG_LOCALE_MAP = {
    "en": "en-IN",
    "hi": "hi-IN",
    "or": "or-IN",
}


class SpeechProvider(ABC):
    @abstractmethod
    def capabilities(self) -> dict:
        ...

    @abstractmethod
    def transcribe(self, audio_bytes: bytes, lang: str = "en") -> dict:
        ...

    @abstractmethod
    def synthesize(self, text: str, lang: str = "en") -> dict:
        ...


class BrowserFallbackSpeechProvider(SpeechProvider):
    """Signals client-side Web Speech API usage while keeping API contracts uniform."""

    def capabilities(self) -> dict:
        return {
            "provider": "browser",
            "mode": "client_web_speech",
            "supported_locales": LANG_LOCALE_MAP,
            "cloud_configured": False,
        }

    def transcribe(self, audio_bytes: bytes, lang: str = "en") -> dict:
        return {
            "provider": "browser",
            "mode": "client_web_speech",
            "locale": LANG_LOCALE_MAP.get(lang, "en-IN"),
            "text": "",
            "message": "Server STT is set to browser mode; use Web Speech SpeechRecognition in the browser or configure SPEECH_PROVIDER=bhashini|cloud.",
        }

    def synthesize(self, text: str, lang: str = "en") -> dict:
        return {
            "provider": "browser",
            "mode": "client_web_speech",
            "locale": LANG_LOCALE_MAP.get(lang, "en-IN"),
            "audio_base64": None,
            "text": text,
            "message": "Use browser speechSynthesis for client playback, or configure SPEECH_PROVIDER=bhashini|cloud for server audio.",
        }


class CloudSpeechProvider(SpeechProvider):
    """Adapter for Bhashini / cloud REST STT & TTS endpoints configured via .env."""

    def __init__(self, provider: str, api_key: str, api_url: str):
        self.provider = provider
        self.api_key = api_key
        self.api_url = api_url.rstrip("/")
        self.fallback = BrowserFallbackSpeechProvider()

    def capabilities(self) -> dict:
        configured = bool(self.api_key and self.api_url)
        return {
            "provider": self.provider,
            "mode": "cloud_rest" if configured else "client_web_speech",
            "supported_locales": LANG_LOCALE_MAP,
            "cloud_configured": configured,
        }

    def transcribe(self, audio_bytes: bytes, lang: str = "en") -> dict:
        if not (self.api_key and self.api_url):
            return self.fallback.transcribe(audio_bytes, lang)
        try:
            payload = {
                "audio_base64": base64.b64encode(audio_bytes).decode("ascii"),
                "language": lang,
                "locale": LANG_LOCALE_MAP.get(lang, "en-IN"),
            }
            headers = {"Authorization": f"Bearer {self.api_key}"}
            with httpx.Client(timeout=20.0) as client:
                resp = client.post(f"{self.api_url}/stt", json=payload, headers=headers)
                resp.raise_for_status()
                data = resp.json()
                return {
                    "provider": self.provider,
                    "mode": "cloud_rest",
                    "locale": LANG_LOCALE_MAP.get(lang, "en-IN"),
                    "text": data.get("text", ""),
                }
        except Exception:
            return self.fallback.transcribe(audio_bytes, lang)

    def synthesize(self, text: str, lang: str = "en") -> dict:
        if not (self.api_key and self.api_url):
            return self.fallback.synthesize(text, lang)
        try:
            payload = {
                "text": text,
                "language": lang,
                "locale": LANG_LOCALE_MAP.get(lang, "en-IN"),
            }
            headers = {"Authorization": f"Bearer {self.api_key}"}
            with httpx.Client(timeout=20.0) as client:
                resp = client.post(f"{self.api_url}/tts", json=payload, headers=headers)
                resp.raise_for_status()
                data = resp.json()
                return {
                    "provider": self.provider,
                    "mode": "cloud_rest",
                    "locale": LANG_LOCALE_MAP.get(lang, "en-IN"),
                    "audio_base64": data.get("audio_base64"),
                    "text": text,
                }
        except Exception:
            return self.fallback.synthesize(text, lang)


def get_speech_provider() -> SpeechProvider:
    settings = get_settings()
    provider = settings.speech_provider.lower().strip()
    if provider != "browser" and settings.speech_api_key and settings.speech_api_url:
        return CloudSpeechProvider(provider, settings.speech_api_key, settings.speech_api_url)
    return BrowserFallbackSpeechProvider()
