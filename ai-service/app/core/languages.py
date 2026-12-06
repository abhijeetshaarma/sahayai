"""Canonical registry for English and all 22 Eighth Schedule languages of India."""

from __future__ import annotations

LANGUAGES: list[dict] = [
    {"code": "en", "english_name": "English", "native_name": "English", "script_family": "Latin", "unicode_ranges": "U+0041-U+007A", "bcp47_tag": "en-IN", "scheduled_eighth": False},
    {"code": "as", "english_name": "Assamese", "native_name": "অসমীয়া", "script_family": "Bengali-Assamese", "unicode_ranges": "U+0980-U+09FF", "bcp47_tag": "as-IN", "scheduled_eighth": True},
    {"code": "bn", "english_name": "Bengali", "native_name": "বাংলা", "script_family": "Bengali-Assamese", "unicode_ranges": "U+0980-U+09FF", "bcp47_tag": "bn-IN", "scheduled_eighth": True},
    {"code": "brx", "english_name": "Bodo", "native_name": "बड़ो", "script_family": "Devanagari", "unicode_ranges": "U+0900-U+097F", "bcp47_tag": "brx-IN", "scheduled_eighth": True},
    {"code": "doi", "english_name": "Dogri", "native_name": "डोगरी", "script_family": "Devanagari", "unicode_ranges": "U+0900-U+097F", "bcp47_tag": "doi-IN", "scheduled_eighth": True},
    {"code": "gu", "english_name": "Gujarati", "native_name": "ગુજરાતી", "script_family": "Gujarati", "unicode_ranges": "U+0A80-U+0AFF", "bcp47_tag": "gu-IN", "scheduled_eighth": True},
    {"code": "hi", "english_name": "Hindi", "native_name": "हिन्दी", "script_family": "Devanagari", "unicode_ranges": "U+0900-U+097F", "bcp47_tag": "hi-IN", "scheduled_eighth": True},
    {"code": "kn", "english_name": "Kannada", "native_name": "ಕನ್ನಡ", "script_family": "Kannada", "unicode_ranges": "U+0C80-U+0CFF", "bcp47_tag": "kn-IN", "scheduled_eighth": True},
    {"code": "ks", "english_name": "Kashmiri", "native_name": "کٲشُر / कॉशुर", "script_family": "Perso-Arabic / Devanagari", "unicode_ranges": "U+0600-U+06FF,U+0900-U+097F", "bcp47_tag": "ks-IN", "scheduled_eighth": True},
    {"code": "kok", "english_name": "Konkani", "native_name": "कोंकणी", "script_family": "Devanagari", "unicode_ranges": "U+0900-U+097F", "bcp47_tag": "kok-IN", "scheduled_eighth": True},
    {"code": "mai", "english_name": "Maithili", "native_name": "मैथिली", "script_family": "Devanagari", "unicode_ranges": "U+0900-U+097F", "bcp47_tag": "mai-IN", "scheduled_eighth": True},
    {"code": "ml", "english_name": "Malayalam", "native_name": "മലയാളം", "script_family": "Malayalam", "unicode_ranges": "U+0D00-U+0D7F", "bcp47_tag": "ml-IN", "scheduled_eighth": True},
    {"code": "mni", "english_name": "Manipuri", "native_name": "ꯃꯩꯇꯩꯂꯣꯟ", "script_family": "Meitei Mayek / Bengali", "unicode_ranges": "U+ABC0-U+ABFF,U+0980-U+09FF", "bcp47_tag": "mni-IN", "scheduled_eighth": True},
    {"code": "mr", "english_name": "Marathi", "native_name": "मराठी", "script_family": "Devanagari", "unicode_ranges": "U+0900-U+097F", "bcp47_tag": "mr-IN", "scheduled_eighth": True},
    {"code": "ne", "english_name": "Nepali", "native_name": "नेपाली", "script_family": "Devanagari", "unicode_ranges": "U+0900-U+097F", "bcp47_tag": "ne-IN", "scheduled_eighth": True},
    {"code": "or", "english_name": "Odia", "native_name": "ଓଡ଼ିଆ", "script_family": "Odia", "unicode_ranges": "U+0B00-U+0B7F", "bcp47_tag": "or-IN", "scheduled_eighth": True},
    {"code": "pa", "english_name": "Punjabi", "native_name": "ਪੰਜਾਬੀ", "script_family": "Gurmukhi", "unicode_ranges": "U+0A00-U+0A7F", "bcp47_tag": "pa-IN", "scheduled_eighth": True},
    {"code": "sa", "english_name": "Sanskrit", "native_name": "संस्कृतम्", "script_family": "Devanagari", "unicode_ranges": "U+0900-U+097F", "bcp47_tag": "sa-IN", "scheduled_eighth": True},
    {"code": "sat", "english_name": "Santali", "native_name": "ᱥᱟᱱᱛᱟᱲᱤ", "script_family": "Ol Chiki", "unicode_ranges": "U+1C50-U+1C7F", "bcp47_tag": "sat-IN", "scheduled_eighth": True},
    {"code": "sd", "english_name": "Sindhi", "native_name": "سنڌي / सिन्धी", "script_family": "Perso-Arabic / Devanagari", "unicode_ranges": "U+0600-U+06FF,U+0900-U+097F", "bcp47_tag": "sd-IN", "scheduled_eighth": True},
    {"code": "ta", "english_name": "Tamil", "native_name": "தமிழ்", "script_family": "Tamil", "unicode_ranges": "U+0B80-U+0BFF", "bcp47_tag": "ta-IN", "scheduled_eighth": True},
    {"code": "te", "english_name": "Telugu", "native_name": "తెలుగు", "script_family": "Telugu", "unicode_ranges": "U+0C00-U+0C7F", "bcp47_tag": "te-IN", "scheduled_eighth": True},
    {"code": "ur", "english_name": "Urdu", "native_name": "اردو", "script_family": "Perso-Arabic", "unicode_ranges": "U+0600-U+06FF", "bcp47_tag": "ur-IN", "scheduled_eighth": True},
]

LANGUAGE_BY_CODE: dict[str, dict] = {item["code"]: item for item in LANGUAGES}
SUPPORTED_LANGUAGE_CODES: set[str] = set(LANGUAGE_BY_CODE.keys())
LANG_LOCALE_MAP: dict[str, str] = {item["code"]: item["bcp47_tag"] for item in LANGUAGES}
LANGUAGE_NAMES: dict[str, str] = {item["code"]: item["english_name"] for item in LANGUAGES}

DEVANAGARI_CODES: set[str] = {"hi", "mr", "ne", "kok", "mai", "brx", "doi", "sa", "sd", "ks"}
BENGALI_SCRIPT_CODES: set[str] = {"bn", "as", "mni"}
ARABIC_SCRIPT_CODES: set[str] = {"ur", "sd", "ks"}
