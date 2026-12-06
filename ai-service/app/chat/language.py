"""Unicode script-block language detection across English and all 22 Eighth Schedule languages."""

from app.core.languages import (
    ARABIC_SCRIPT_CODES,
    BENGALI_SCRIPT_CODES,
    DEVANAGARI_CODES,
    SUPPORTED_LANGUAGE_CODES,
)


def _normalize_fallback(fallback: str) -> str:
    code = (fallback or "en").strip().lower()
    return code if code in SUPPORTED_LANGUAGE_CODES else "en"


def detect_language(text: str, fallback: str = "en") -> str:
    """Detect script across Indian Unicode blocks and honor explicit user preference for shared scripts."""
    safe_fallback = _normalize_fallback(fallback)
    if not text:
        return safe_fallback

    counts = {
        "devanagari": 0,
        "bengali": 0,
        "gurmukhi": 0,
        "gujarati": 0,
        "odia": 0,
        "tamil": 0,
        "telugu": 0,
        "kannada": 0,
        "malayalam": 0,
        "olchiki": 0,
        "meitei": 0,
        "arabic": 0,
    }

    for ch in text:
        cp = ord(ch)
        if 0x0900 <= cp <= 0x097F:
            counts["devanagari"] += 1
        elif 0x0980 <= cp <= 0x09FF:
            counts["bengali"] += 1
        elif 0x0A00 <= cp <= 0x0A7F:
            counts["gurmukhi"] += 1
        elif 0x0A80 <= cp <= 0x0AFF:
            counts["gujarati"] += 1
        elif 0x0B00 <= cp <= 0x0B7F:
            counts["odia"] += 1
        elif 0x0B80 <= cp <= 0x0BFF:
            counts["tamil"] += 1
        elif 0x0C00 <= cp <= 0x0C7F:
            counts["telugu"] += 1
        elif 0x0C80 <= cp <= 0x0CFF:
            counts["kannada"] += 1
        elif 0x0D00 <= cp <= 0x0D7F:
            counts["malayalam"] += 1
        elif 0x1C50 <= cp <= 0x1C7F:
            counts["olchiki"] += 1
        elif 0xABC0 <= cp <= 0xABFF:
            counts["meitei"] += 1
        elif 0x0600 <= cp <= 0x06FF:
            counts["arabic"] += 1

    dominant_script, max_count = max(counts.items(), key=lambda kv: kv[1])
    if max_count == 0:
        return safe_fallback

    if dominant_script == "odia":
        return "or"
    if dominant_script == "gurmukhi":
        return "pa"
    if dominant_script == "gujarati":
        return "gu"
    if dominant_script == "tamil":
        return "ta"
    if dominant_script == "telugu":
        return "te"
    if dominant_script == "kannada":
        return "kn"
    if dominant_script == "malayalam":
        return "ml"
    if dominant_script == "olchiki":
        return "sat"
    if dominant_script == "meitei":
        return "mni"
    if dominant_script == "bengali":
        if safe_fallback in BENGALI_SCRIPT_CODES:
            return safe_fallback
        if "\u09f0" in text or "\u09f1" in text:  # Assamese 'ৰ' / 'ৱ'
            return "as"
        return "bn"
    if dominant_script == "arabic":
        if safe_fallback in ARABIC_SCRIPT_CODES:
            return safe_fallback
        return "ur"
    if dominant_script == "devanagari":
        if safe_fallback in DEVANAGARI_CODES:
            return safe_fallback
        if "\u0933" in text or any(
            tok in text for tok in ("आहेत", "आहे", "योजनेचे", "शेतकऱ्यांसाठी", "महाराष्ट्रातील", "काय")
        ):
            return "mr"
        return "hi"

    return safe_fallback
