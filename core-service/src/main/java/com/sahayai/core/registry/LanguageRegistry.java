package com.sahayai.core.registry;

import java.util.*;

public final class LanguageRegistry {

    public record LanguageInfo(
            String code,
            String englishName,
            String nativeName,
            String scriptFamily,
            String unicodeRanges,
            String bcp47Tag,
            boolean scheduledEighth
    ) {}

    public static final String LANGUAGE_REGEX =
            "en|as|bn|brx|doi|gu|hi|kn|ks|kok|mai|ml|mni|mr|ne|or|pa|sa|sat|sd|ta|te|ur";

    public static final List<LanguageInfo> ALL_LANGUAGES = List.of(
            new LanguageInfo("en", "English", "English", "Latin", "U+0041-U+007A", "en-IN", false),
            new LanguageInfo("as", "Assamese", "অসমীয়া", "Bengali-Assamese", "U+0980-U+09FF", "as-IN", true),
            new LanguageInfo("bn", "Bengali", "বাংলা", "Bengali-Assamese", "U+0980-U+09FF", "bn-IN", true),
            new LanguageInfo("brx", "Bodo", "बड़ो", "Devanagari", "U+0900-U+097F", "brx-IN", true),
            new LanguageInfo("doi", "Dogri", "डोगरी", "Devanagari", "U+0900-U+097F", "doi-IN", true),
            new LanguageInfo("gu", "Gujarati", "ગુજરાતી", "Gujarati", "U+0A80-U+0AFF", "gu-IN", true),
            new LanguageInfo("hi", "Hindi", "हिन्दी", "Devanagari", "U+0900-U+097F", "hi-IN", true),
            new LanguageInfo("kn", "Kannada", "ಕನ್ನಡ", "Kannada", "U+0C80-U+0CFF", "kn-IN", true),
            new LanguageInfo("ks", "Kashmiri", "کٲشُر / कॉशुर", "Perso-Arabic / Devanagari", "U+0600-U+06FF,U+0900-U+097F", "ks-IN", true),
            new LanguageInfo("kok", "Konkani", "कोंकणी", "Devanagari", "U+0900-U+097F", "kok-IN", true),
            new LanguageInfo("mai", "Maithili", "मैथिली", "Devanagari", "U+0900-U+097F", "mai-IN", true),
            new LanguageInfo("ml", "Malayalam", "മലയാളം", "Malayalam", "U+0D00-U+0D7F", "ml-IN", true),
            new LanguageInfo("mni", "Manipuri", "ꯃꯩꯇꯩꯂꯣꯟ", "Meitei Mayek / Bengali", "U+ABC0-U+ABFF,U+0980-U+09FF", "mni-IN", true),
            new LanguageInfo("mr", "Marathi", "मराठी", "Devanagari", "U+0900-U+097F", "mr-IN", true),
            new LanguageInfo("ne", "Nepali", "नेपाली", "Devanagari", "U+0900-U+097F", "ne-IN", true),
            new LanguageInfo("or", "Odia", "ଓଡ଼ିଆ", "Odia", "U+0B00-U+0B7F", "or-IN", true),
            new LanguageInfo("pa", "Punjabi", "ਪੰਜਾਬੀ", "Gurmukhi", "U+0A00-U+0A7F", "pa-IN", true),
            new LanguageInfo("sa", "Sanskrit", "संस्कृतम्", "Devanagari", "U+0900-U+097F", "sa-IN", true),
            new LanguageInfo("sat", "Santali", "ᱥᱟᱱᱛᱟᱲᱤ", "Ol Chiki", "U+1C50-U+1C7F", "sat-IN", true),
            new LanguageInfo("sd", "Sindhi", "سنڌي / सिन्धी", "Perso-Arabic / Devanagari", "U+0600-U+06FF,U+0900-U+097F", "sd-IN", true),
            new LanguageInfo("ta", "Tamil", "தமிழ்", "Tamil", "U+0B80-U+0BFF", "ta-IN", true),
            new LanguageInfo("te", "Telugu", "తెలుగు", "Telugu", "U+0C00-U+0C7F", "te-IN", true),
            new LanguageInfo("ur", "Urdu", "اردو", "Perso-Arabic", "U+0600-U+06FF", "ur-IN", true)
    );

    public static final Set<String> SUPPORTED_CODES = ALL_LANGUAGES.stream()
            .map(LanguageInfo::code)
            .collect(java.util.stream.Collectors.toUnmodifiableSet());

    private LanguageRegistry() {
    }

    public static boolean isSupported(String code) {
        return code != null && SUPPORTED_CODES.contains(code.trim().toLowerCase(Locale.ROOT));
    }

    public static String normalizeOrDefault(String code) {
        if (code == null || code.isBlank()) {
            return "en";
        }
        String norm = code.trim().toLowerCase(Locale.ROOT);
        return SUPPORTED_CODES.contains(norm) ? norm : "en";
    }
}
