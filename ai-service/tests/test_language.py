from app.chat.language import detect_language


def test_detects_odia_unicode_range():
    assert detect_language("ମୁଁ ଓଡ଼ିଶାର ଜଣେ ଚାଷୀ") == "or"


def test_detects_hindi_devanagari_unicode_range():
    assert detect_language("मैं एक किसान हूँ") == "hi"


def test_defaults_to_english_for_latin_text():
    assert detect_language("I am a farmer with 2 acres of land") == "en"


def test_empty_text_uses_fallback():
    assert detect_language("", fallback="hi") == "hi"
