export interface LanguageMeta {
  code: string;
  englishName: string;
  nativeName: string;
  script: string;
  bcp47: string;
  scheduledEighth: boolean;
}

export const ALL_LANGUAGES: LanguageMeta[] = [
  { code: "en", englishName: "English", nativeName: "English", script: "Latin", bcp47: "en-IN", scheduledEighth: false },
  { code: "as", englishName: "Assamese", nativeName: "অসমীয়া", script: "Bengali–Assamese", bcp47: "as-IN", scheduledEighth: true },
  { code: "bn", englishName: "Bengali", nativeName: "বাংলা", script: "Bengali–Assamese", bcp47: "bn-IN", scheduledEighth: true },
  { code: "brx", englishName: "Bodo", nativeName: "बड़ो", script: "Devanagari", bcp47: "brx-IN", scheduledEighth: true },
  { code: "doi", englishName: "Dogri", nativeName: "डोगरी", script: "Devanagari", bcp47: "doi-IN", scheduledEighth: true },
  { code: "gu", englishName: "Gujarati", nativeName: "ગુજરાતી", script: "Gujarati", bcp47: "gu-IN", scheduledEighth: true },
  { code: "hi", englishName: "Hindi", nativeName: "हिन्दी", script: "Devanagari", bcp47: "hi-IN", scheduledEighth: true },
  { code: "kn", englishName: "Kannada", nativeName: "ಕನ್ನಡ", script: "Kannada", bcp47: "kn-IN", scheduledEighth: true },
  { code: "ks", englishName: "Kashmiri", nativeName: "کٲشُر / कॉशुर", script: "Perso-Arabic / Devanagari", bcp47: "ks-IN", scheduledEighth: true },
  { code: "kok", englishName: "Konkani", nativeName: "कोंकणी", script: "Devanagari", bcp47: "kok-IN", scheduledEighth: true },
  { code: "mai", englishName: "Maithili", nativeName: "मैथिली", script: "Devanagari", bcp47: "mai-IN", scheduledEighth: true },
  { code: "ml", englishName: "Malayalam", nativeName: "മലയാളം", script: "Malayalam", bcp47: "ml-IN", scheduledEighth: true },
  { code: "mni", englishName: "Manipuri", nativeName: "ꯃꯩꯇꯩꯂꯣꯟ", script: "Meitei Mayek / Bengali", bcp47: "mni-IN", scheduledEighth: true },
  { code: "mr", englishName: "Marathi", nativeName: "मराठी", script: "Devanagari", bcp47: "mr-IN", scheduledEighth: true },
  { code: "ne", englishName: "Nepali", nativeName: "नेपाली", script: "Devanagari", bcp47: "ne-IN", scheduledEighth: true },
  { code: "or", englishName: "Odia", nativeName: "ଓଡ଼ିଆ", script: "Odia", bcp47: "or-IN", scheduledEighth: true },
  { code: "pa", englishName: "Punjabi", nativeName: "ਪੰਜਾਬੀ", script: "Gurmukhi", bcp47: "pa-IN", scheduledEighth: true },
  { code: "sa", englishName: "Sanskrit", nativeName: "संस्कृतम्", script: "Devanagari", bcp47: "sa-IN", scheduledEighth: true },
  { code: "sat", englishName: "Santali", nativeName: "ᱥᱟᱱᱛᱟᱲᱤ", script: "Ol Chiki", bcp47: "sat-IN", scheduledEighth: true },
  { code: "sd", englishName: "Sindhi", nativeName: "سنڌي / सिन्धी", script: "Perso-Arabic / Devanagari", bcp47: "sd-IN", scheduledEighth: true },
  { code: "ta", englishName: "Tamil", nativeName: "தமிழ்", script: "Tamil", bcp47: "ta-IN", scheduledEighth: true },
  { code: "te", englishName: "Telugu", nativeName: "తెలుగు", script: "Telugu", bcp47: "te-IN", scheduledEighth: true },
  { code: "ur", englishName: "Urdu", nativeName: "اردو", script: "Perso-Arabic", bcp47: "ur-IN", scheduledEighth: true },
];

export const LANGUAGE_CODE_SET = new Set(ALL_LANGUAGES.map((l) => l.code));

export function getLanguageMeta(code: string): LanguageMeta {
  return ALL_LANGUAGES.find((l) => l.code === code) || ALL_LANGUAGES[0];
}
