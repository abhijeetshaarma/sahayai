CREATE TABLE IF NOT EXISTS supported_languages (
    code TEXT PRIMARY KEY,
    english_name TEXT NOT NULL,
    native_name TEXT NOT NULL,
    script_family TEXT NOT NULL,
    unicode_ranges TEXT NOT NULL,
    bcp47_tag TEXT NOT NULL,
    scheduled_eighth BOOLEAN NOT NULL DEFAULT true,
    display_order INT NOT NULL
);

INSERT INTO supported_languages (code, english_name, native_name, script_family, unicode_ranges, bcp47_tag, scheduled_eighth, display_order)
VALUES
    ('en', 'English', 'English', 'Latin', 'U+0041-U+007A', 'en-IN', false, 0),
    ('as', 'Assamese', 'অসমীয়া', 'Bengali-Assamese', 'U+0980-U+09FF', 'as-IN', true, 1),
    ('bn', 'Bengali', 'বাংলা', 'Bengali-Assamese', 'U+0980-U+09FF', 'bn-IN', true, 2),
    ('brx', 'Bodo', 'बड़ो', 'Devanagari', 'U+0900-U+097F', 'brx-IN', true, 3),
    ('doi', 'Dogri', 'डोगरी', 'Devanagari', 'U+0900-U+097F', 'doi-IN', true, 4),
    ('gu', 'Gujarati', 'ગુજરાતી', 'Gujarati', 'U+0A80-U+0AFF', 'gu-IN', true, 5),
    ('hi', 'Hindi', 'हिन्दी', 'Devanagari', 'U+0900-U+097F', 'hi-IN', true, 6),
    ('kn', 'Kannada', 'ಕನ್ನಡ', 'Kannada', 'U+0C80-U+0CFF', 'kn-IN', true, 7),
    ('ks', 'Kashmiri', 'کٲشُر / कॉशुर', 'Perso-Arabic / Devanagari', 'U+0600-U+06FF,U+0900-U+097F', 'ks-IN', true, 8),
    ('kok', 'Konkani', 'कोंकणी', 'Devanagari', 'U+0900-U+097F', 'kok-IN', true, 9),
    ('mai', 'Maithili', 'मैथिली', 'Devanagari', 'U+0900-U+097F', 'mai-IN', true, 10),
    ('ml', 'Malayalam', 'മലയാളം', 'Malayalam', 'U+0D00-U+0D7F', 'ml-IN', true, 11),
    ('mni', 'Manipuri', 'ꯃꯩꯇꯩꯂꯣꯟ', 'Meitei Mayek / Bengali', 'U+ABC0-U+ABFF,U+0980-U+09FF', 'mni-IN', true, 12),
    ('mr', 'Marathi', 'मराठी', 'Devanagari', 'U+0900-U+097F', 'mr-IN', true, 13),
    ('ne', 'Nepali', 'नेपाली', 'Devanagari', 'U+0900-U+097F', 'ne-IN', true, 14),
    ('or', 'Odia', 'ଓଡ଼ିଆ', 'Odia', 'U+0B00-U+0B7F', 'or-IN', true, 15),
    ('pa', 'Punjabi', 'ਪੰਜਾਬੀ', 'Gurmukhi', 'U+0A00-U+0A7F', 'pa-IN', true, 16),
    ('sa', 'Sanskrit', 'संस्कृतम्', 'Devanagari', 'U+0900-U+097F', 'sa-IN', true, 17),
    ('sat', 'Santali', 'ᱥᱟᱱᱛᱟᱲᱤ', 'Ol Chiki', 'U+1C50-U+1C7F', 'sat-IN', true, 18),
    ('sd', 'Sindhi', 'سنڌي / सिन्धी', 'Perso-Arabic / Devanagari', 'U+0600-U+06FF,U+0900-U+097F', 'sd-IN', true, 19),
    ('ta', 'Tamil', 'தமிழ்', 'Tamil', 'U+0B80-U+0BFF', 'ta-IN', true, 20),
    ('te', 'Telugu', 'తెలుగు', 'Telugu', 'U+0C00-U+0C7F', 'te-IN', true, 21),
    ('ur', 'Urdu', 'اردو', 'Perso-Arabic', 'U+0600-U+06FF', 'ur-IN', true, 22)
ON CONFLICT (code) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_schemes_state_active ON schemes (state, active);
CREATE INDEX IF NOT EXISTS idx_offices_state_district ON office_locations (state, district);
