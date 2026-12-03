def detect_language(text: str, fallback: str = "en") -> str:
    """Detect Odia (U+0B00-U+0B7F), Hindi/Devanagari (U+0900-U+097F), or fallback English."""
    if not text:
        return fallback
    odia_count = 0
    devanagari_count = 0
    for ch in text:
        cp = ord(ch)
        if 0x0B00 <= cp <= 0x0B7F:
            odia_count += 1
        elif 0x0900 <= cp <= 0x097F:
            devanagari_count += 1
    if odia_count > 0 and odia_count >= devanagari_count:
        return "or"
    if devanagari_count > 0:
        return "hi"
    return fallback if fallback in ("en", "hi", "or") else "en"
