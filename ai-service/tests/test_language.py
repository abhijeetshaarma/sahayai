from app.chat.language import detect_language
from app.core.languages import LANGUAGES, SUPPORTED_LANGUAGE_CODES


def test_detects_odia_unicode_range():
    assert detect_language("ମୁଁ ଓଡ଼ିଶାର ଜଣେ ଚାଷୀ") == "or"


def test_detects_hindi_devanagari_unicode_range():
    assert detect_language("मैं एक किसान हूँ") == "hi"


def test_defaults_to_english_for_latin_text():
    assert detect_language("I am a farmer with 2 acres of land") == "en"


def test_empty_text_uses_fallback():
    assert detect_language("", fallback="hi") == "hi"


def test_canonical_registry_contains_english_and_all_22_scheduled_languages():
    assert len(LANGUAGES) == 23
    scheduled = [item for item in LANGUAGES if item["scheduled_eighth"]]
    assert len(scheduled) == 22
    expected = {
        "as", "bn", "brx", "doi", "gu", "hi", "kn", "ks", "kok", "mai", "ml",
        "mni", "mr", "ne", "or", "pa", "sa", "sat", "sd", "ta", "te", "ur",
    }
    assert expected.issubset(SUPPORTED_LANGUAGE_CODES)


def test_detects_all_indian_script_blocks_and_shared_script_fallbacks():
    assert detect_language("தமிழ்நாட்டில் விவசாயி") == "ta"
    assert detect_language("తెలంగాణ రైతు") == "te"
    assert detect_language("পশ্চিমবঙ্গের কৃষক") == "bn"
    assert detect_language("অসমীয়া কৃষক ৰাইজ") == "as"
    assert detect_language("ગુજરાતનો ખેડૂત") == "gu"
    assert detect_language("ಕರ್ನಾಟಕದ ರೈತ") == "kn"
    assert detect_language("കേരളത്തിലെ കർഷകൻ") == "ml"
    assert detect_language("ਪੰਜਾਬ ਦਾ ਕਿਸਾਨ") == "pa"
    assert detect_language("ᱥᱟᱱᱛᱟᱲᱤ ᱪᱟᱹᱥᱤ") == "sat"
    assert detect_language("ꯃꯩꯇꯩꯂꯣꯟ") == "mni"
    assert detect_language("کسان کی آمدنی") == "ur"
    assert detect_language("کٲشُر", fallback="ks") == "ks"
    assert detect_language("سنڌي", fallback="sd") == "sd"
    # Shared Devanagari honors explicit user language selection, plus Marathi lexical check
    assert detect_language("महाराष्ट्रातील शेतकऱ्यांसाठी नमो शेतकरी महासन्मान निधी योजनेचे फायदे काय आहेत?") == "mr"
    for code in ("hi", "mr", "ne", "kok", "mai", "brx", "doi", "sa"):
        assert detect_language("किसान योजना", fallback=code) == code
