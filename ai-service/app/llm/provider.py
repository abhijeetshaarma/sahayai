import json
import re
from abc import ABC, abstractmethod

import httpx

from app.core.config import get_settings

ALLOWED_PROFILE_FIELDS = {
    "age",
    "gender",
    "occupation",
    "land_acres",
    "annual_income",
    "social_category",
    "state",
    "district",
    "disability",
    "marital_status",
    "education_level",
    "residence_type",
    "owns_pucca_house",
}

FIELD_QUESTIONS = {
    "en": {
        "occupation": "What is your primary occupation (e.g., farmer, student, artisan, self-employed, salaried, unemployed)?",
        "state": "Which state do you reside in (e.g., Odisha)?",
        "age": "What is your age in years?",
        "annual_income": "What is your approximate annual household income in INR?",
        "gender": "What is your gender (male, female, or other)?",
        "social_category": "What is your social category (GENERAL, OBC, SC, ST, or EWS)?",
        "land_acres": "How many acres of agricultural land does your family own?",
        "education_level": "What is your current/highest education level?",
        "marital_status": "What is your marital status (single, married, widowed, or divorced)?",
        "disability": "Do you have a certified disability (yes/no)?",
        "district": "Which district do you live in?",
        "residence_type": "Do you live in an urban or rural area?",
        "owns_pucca_house": "Does your family already own a pucca house (yes/no)?",
    },
    "hi": {
        "occupation": "आपका मुख्य व्यवसाय क्या है (जैसे किसान, छात्र, कारीगर, स्वरोजगार, वेतनभोगी, बेरोजगार)?",
        "state": "आप किस राज्य में रहते हैं (जैसे ओडिशा)?",
        "age": "आपकी आयु (वर्षों में) क्या है?",
        "annual_income": "आपके परिवार की अनुमानित वार्षिक आय (रुपये में) कितनी है?",
        "gender": "आपका लिंग क्या है (पुरुष, महिला या अन्य)?",
        "social_category": "आपकी सामाजिक श्रेणी क्या है (GENERAL, OBC, SC, ST, EWS)?",
        "land_acres": "आपके परिवार के पास कितनी एकड़ कृषि भूमि है?",
        "education_level": "आपकी शैक्षणिक योग्यता क्या है?",
        "marital_status": "आपकी वैवाहिक स्थिति क्या है?",
        "disability": "क्या आपके पास प्रमाणित दिव्यांगता है (हाँ/नहीं)?",
        "district": "आप किस जिले में रहते हैं?",
        "residence_type": "क्या आप शहरी (urban) या ग्रामीण (rural) क्षेत्र में रहते हैं?",
        "owns_pucca_house": "क्या आपके परिवार के पास पहले से पक्का मकान है (हाँ/नहीं)?",
    },
    "or": {
        "occupation": "ଆପଣଙ୍କ ମୁଖ୍ୟ ବୃତ୍ତି କ’ଣ (ଯଥା: ଚାଷୀ, ଛାତ୍ର, କାରିଗର, ସ୍ୱରୋଜଗାର, ବେକାର)?",
        "state": "ଆପଣ କେଉଁ ରାଜ୍ୟରେ ବାସ କରନ୍ତି (ଯଥା: ଓଡ଼ିଶା)?",
        "age": "ଆପଣଙ୍କ ବୟସ କେତେ ବର୍ଷ?",
        "annual_income": "ଆପଣଙ୍କ ପରିବାରର ବାର୍ଷିକ ଆୟ (ଟଙ୍କାରେ) କେତେ?",
        "gender": "ଆପଣଙ୍କ ଲିଙ୍ଗ କ’ଣ (ପୁରୁଷ, ମହିଳା କିମ୍ବା ଅନ୍ୟ)?",
        "social_category": "ଆପଣଙ୍କ ସାମାଜିକ ଶ୍ରେଣୀ କ’ଣ (GENERAL, OBC, SC, ST, EWS)?",
        "land_acres": "ଆପଣଙ୍କ ପରିବାର ପାଖରେ କେତେ ଏକର ଚାଷ ଜମି ଅଛି?",
        "education_level": "ଆପଣଙ୍କ ଶିକ୍ଷାଗତ ଯୋଗ୍ୟତା କ’ଣ?",
        "marital_status": "ଆପଣଙ୍କ ବୈବାହିକ ସ୍ଥିତି କ’ଣ?",
        "disability": "ଆପଣଙ୍କର ପ୍ରମାଣିତ ଦିବ୍ୟାଙ୍ଗତା ଅଛି କି (ହଁ/ନା)?",
        "district": "ଆପଣ କେଉଁ ଜିଲ୍ଲାରେ ରୁହନ୍ତି?",
        "residence_type": "ଆପଣ ସହରାଞ୍ଚଳ ନା ଗ୍ରାମାଞ୍ଚଳରେ ରୁହନ୍ତି?",
        "owns_pucca_house": "ଆପଣଙ୍କ ପରିବାରର ପୂର୍ବରୁ ପକ୍କା ଘର ଅଛି କି (ହଁ/ନା)?",
    },
}

_DIGIT_TRANS = str.maketrans("०१२३४५६७८९୦୧୨୩୪୫୬୭୮୯", "01234567890123456789")

_ODISHA_DISTRICTS: dict[str, str] = {
    "khordha": "Khordha",
    "bhubaneswar": "Khordha",
    "ଖୋର୍ଦ୍ଧା": "Khordha",
    "ଭୁବନେଶ୍ୱର": "Khordha",
    "भुवनेश्वर": "Khordha",
    "cuttack": "Cuttack",
    "କଟକ": "Cuttack",
    "कटक": "Cuttack",
    "puri": "Puri",
    "ପୁରୀ": "Puri",
    "पुरी": "Puri",
    "ganjam": "Ganjam",
    "berhampur": "Ganjam",
    "ଗଞ୍ଜାମ": "Ganjam",
    "sundargarh": "Sundargarh",
    "rourkela": "Sundargarh",
    "ସୁନ୍ଦରଗଡ଼": "Sundargarh",
    "sambalpur": "Sambalpur",
    "ସମ୍ବଲପୁର": "Sambalpur",
    "balasore": "Balasore",
    "baleswar": "Balasore",
    "ବାଲେଶ୍ୱର": "Balasore",
    "mayurbhanj": "Mayurbhanj",
    "ମୟୂରଭଞ୍ଜ": "Mayurbhanj",
    "koraput": "Koraput",
    "କୋରାପୁଟ": "Koraput",
    "kalahandi": "Kalahandi",
    "କଳାହାଣ୍ଡି": "Kalahandi",
}

_STRICT_UPPER_BOUND_RE = re.compile(
    r"(?:less\s+than|under|below|fewer\s+than|lower\s+than|<)\s*(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|lacs|thousand|k)?",
    re.IGNORECASE,
)
_HI_OR_UPPER_RE = re.compile(
    r"(\d+(?:\.\d+)?)\s*(लाख|ଲକ୍ଷ|हजार|हज़ार|ହଜାର)?\s*(?:से\s*कम|ରୁ\s*କମ୍|ରୁ\s*କମ)",
    re.IGNORECASE,
)


def _unit_multiplier(unit: str | None) -> int:
    if not unit:
        return 1
    u = unit.lower()
    if u in ("lakh", "lakhs", "lac", "lacs", "लाख", "ଲକ୍ଷ"):
        return 100000
    if u in ("thousand", "k", "हजार", "हज़ार", "ହଜାର"):
        return 1000
    return 1


def _extract_income(normalized_low: str) -> int | None:
    """Extract annual_income in INR, converting strict '< X' bounds into X - 1 (e.g. < 5 lakhs -> 499999)."""
    m_strict = _STRICT_UPPER_BOUND_RE.search(normalized_low)
    if m_strict:
        num = float(m_strict.group(1))
        mult = _unit_multiplier(m_strict.group(2))
        if mult == 1 and num < 200 and any(u in normalized_low for u in ("lakh", "lac")):
            mult = 100000
        return max(0, int(round(num * mult)) - 1)

    m_indic = _HI_OR_UPPER_RE.search(normalized_low)
    if m_indic:
        num = float(m_indic.group(1))
        mult = _unit_multiplier(m_indic.group(2))
        return max(0, int(round(num * mult)) - 1)

    unit_m = re.search(
        r"(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|lacs|लाख|ଲକ୍ଷ|thousand|हजार|हज़ार|ହଜାର|k\b)",
        normalized_low,
    )
    if unit_m:
        return int(round(float(unit_m.group(1)) * _unit_multiplier(unit_m.group(2))))

    inc_m = re.search(r"(?:income|earn|earning|salary|rs\.?|inr|₹|आय|ଆୟ)[^\d]{0,18}(\d{4,8})", normalized_low)
    if inc_m:
        return int(inc_m.group(1))
    return None


def heuristic_extract_profile(message: str) -> dict:
    """Deterministic multilingual fact extractor used as fallback and validator."""
    # Normalize Devanagari/Odia numerals to ASCII digits and strip grouping commas
    normalized = message.translate(_DIGIT_TRANS).lower()
    low = re.sub(r"(?<=\d),(?=\d)", "", normalized)
    facts: dict = {}

    # Occupation (also infer female for HI/OR feminine student/homemaker terms)
    if any(k in low for k in ("farmer", "kisan", "किसान", "कृषक", "ଚାଷୀ", "କୃଷକ")):
        facts["occupation"] = "farmer"
    elif any(k in low for k in ("छात्रा", "ଛାତ୍ରୀ")):
        facts["occupation"] = "student"
        facts["gender"] = "female"
    elif any(k in low for k in ("student", "छात्र", "ଛାତ୍ର", "college", "scholarship", "b.tech", "btech")):
        facts["occupation"] = "student"
    elif any(k in low for k in ("homemaker", "housewife", "गृहिणी", "ଗୃହିଣୀ")):
        facts["occupation"] = "homemaker"
        facts["gender"] = "female"
    elif any(k in low for k in ("retired", "pensioner", "सेवानिवृत्त", "ଅବସରପ୍ରାପ୍ତ")):
        facts["occupation"] = "retired"
    elif any(k in low for k in ("artisan", "carpenter", "weaver", "blacksmith", "कारीगर", "କାରିଗର")):
        facts["occupation"] = "artisan"
    elif any(k in low for k in ("unemployed", "बेरोजगार", "ବେକାର")):
        facts["occupation"] = "unemployed"
    elif any(k in low for k in ("self-employed", "self employed", "vendor", "business", "shop", "व्यवसाय", "ବ୍ୟବସାୟ", "ବ୍ୟବସାୟୀ")):
        facts["occupation"] = "self_employed"
    elif any(k in low for k in ("salaried", "job", "employee", "वेतनभोगी", "କର୍ମଚାରୀ")):
        facts["occupation"] = "salaried"
    elif any(k in low for k in ("labourer", "laborer", "worker", "मजदूर", "ଶ୍ରମିକ")):
        facts["occupation"] = "labourer"

    # Gender
    if any(k in low for k in ("female", "woman", "women", "girl", "widow", "महिला", "औरत", "विधवा", "लड़की", "बालिका", "ମହିଳା", "ବିଧବା", "ଝିଅ", "ସ୍ତ୍ରୀ")):
        facts["gender"] = "female"
    elif re.search(r"\b(male|man|boy)\b", low) or any(k in low for k in ("पुरुष", "लड़का", "ପୁରୁଷ", "ପୁଅ")):
        facts["gender"] = "male"
    elif any(k in low for k in ("transgender", "non-binary")):
        facts["gender"] = "other"

    # Marital status
    if any(k in low for k in ("widow", "widowed", "विधवा", "ବିଧବା")):
        facts["marital_status"] = "widowed"
    elif any(k in low for k in ("divorced", "तलाकशुदा", "ଛାଡ଼ପତ୍ର")):
        facts["marital_status"] = "divorced"
    elif any(k in low for k in ("unmarried", "single", "अविवाहित", "ଅବିବାହିତ")):
        facts["marital_status"] = "single"
    elif any(k in low for k in ("married", "विवाहित", "ବିବାହିତ")):
        facts["marital_status"] = "married"

    # District & State
    for alias, canonical_district in _ODISHA_DISTRICTS.items():
        if re.search(rf"(?<!\w){re.escape(alias)}(?!\w)", low):
            facts["district"] = canonical_district
            facts["state"] = "Odisha"
            break
    if any(k in low for k in ("odisha", "orissa", "ओडिशा", "ଓଡ଼ିଶା", "ଓଡିଶା")):
        facts["state"] = "Odisha"

    # Residence type
    if any(k in low for k in ("urban", "city", "town", "municipal", "शहरी", "ସହର")):
        facts["residence_type"] = "urban"
    elif any(k in low for k in ("rural", "village", "gram", "panchayat", "ग्रामीण", "पंचायत", "ଗ୍ରାମ", "ପଞ୍ଚାୟତ")):
        facts["residence_type"] = "rural"

    # Housing ownership
    if any(
        k in low
        for k in (
            "no pucca house",
            "don't own a house",
            "don't own a pucca house",
            "do not own a house",
            "homeless",
            "kutcha house",
            "kuccha house",
            "पक्का मकान नहीं",
            "पक्का घर नहीं",
            "कच्चा मकान",
            "कच्चा घर",
            "ପକ୍କା ଘର ନାହିଁ",
            "କଚ୍ଚା ଘର",
        )
    ):
        facts["owns_pucca_house"] = False
    elif any(
        k in low
        for k in (
            "own a pucca house",
            "already have a pucca house",
            "पक्का मकान है",
            "पक्का घर है",
            "ପକ୍କା ଘର ଅଛି",
        )
    ):
        facts["owns_pucca_house"] = True

    # Social category (check Indic category phrases before English abbreviations)
    if any(k in low for k in ("अनुसूचित जनजाति", "ଅନୁସୂଚିତ ଜନଜାତି", "आदिवासी", "ଆଦିବାସୀ")):
        facts["social_category"] = "ST"
    elif any(k in low for k in ("अनुसूचित जाति", "ଅନୁସୂଚିତ ଜାତି")):
        facts["social_category"] = "SC"
    elif any(k in low for k in ("अन्य पिछड़ा वर्ग", "पिछड़ा वर्ग", "ପଛୁଆ ବର୍ଗ")):
        facts["social_category"] = "OBC"
    elif any(k in low for k in ("आर्थिक रूप से कमजोर", "ଆର୍ଥିକ ଦୁର୍ବଳ")):
        facts["social_category"] = "EWS"
    elif any(k in low for k in ("सामान्य वर्ग", "ସାଧାରଣ ବର୍ଗ")):
        facts["social_category"] = "GENERAL"
    else:
        for cat in ("SC", "ST", "OBC", "EWS", "GENERAL"):
            if re.search(rf"\b{cat.lower()}\b", low):
                facts["social_category"] = cat
                break

    # Disability (check explicit negations BEFORE positive terms)
    if any(
        k in low
        for k in (
            "no disability",
            "no certified disability",
            "not disabled",
            "without disability",
            "दिव्यांग नहीं",
            "विकलांग नहीं",
            "ଦିବ୍ୟାଙ୍ଗ ନୁହେଁ",
        )
    ):
        facts["disability"] = False
    elif any(k in low for k in ("disabled", "disability", "divyang", "handicapped", "दिव्यांग", "विकलांग", "ଦିବ୍ୟାଙ୍ଗ")):
        facts["disability"] = True

    # Land acres
    land_m = re.search(r"(\d+(?:\.\d+)?)\s*(?:acres?|acre|एकड़|ଏକର)", low)
    if land_m:
        facts["land_acres"] = float(land_m.group(1))
    elif any(k in low for k in ("landless", "भूमिहीन", "ଭୂମିହୀନ")):
        facts["land_acres"] = 0.0

    # Age
    age_m = re.search(
        r"(?:age(?:\s+is)?\s*[:=]?\s*|aged\s*|i am\s*|my age\s*[:=]?\s*|(?:मेरी\s*)?(?:उम्र|आयु)\s*[:=]?\s*|(?:ମୋ\s*)?ବୟସ\s*[:=]?\s*)(\d{1,3})\b|(\d{1,3})\s*(?:years?\s*old|yrs|साल|वर्ष|ବର୍ଷ)",
        low,
    )
    if age_m:
        val = int(age_m.group(1) or age_m.group(2))
        if 1 <= val <= 120:
            facts["age"] = val

    # Annual income (supports '< 5 lakhs' -> 499999, thousand/k, and Indic numerals)
    income = _extract_income(low)
    if income is not None:
        facts["annual_income"] = income

    # Education
    if any(k in low for k in ("postgraduate", "masters", "m.tech", "mtech", "msc", "ma ", "स्नातकोत्तर", "ସ୍ନାତକୋତ୍ତର")):
        facts["education_level"] = "postgraduate"
    elif any(k in low for k in ("graduate", "b.tech", "btech", "b.e ", "bachelor", "bsc", "ba ", "college", "degree", "स्नातक", "ସ୍ନାତକ")):
        facts["education_level"] = "graduate"
    elif any(k in low for k in ("diploma", "iti", "डिप्लोमा", "ଡିପ୍ଲୋମା")):
        facts["education_level"] = "iti_diploma"
    elif any(k in low for k in ("12th", "+2", "higher secondary", "12वीं", "ବାରହवीं", "ଯୁକ୍ତ 2", "ଯୁକ୍ତ ଦୁଇ")):
        facts["education_level"] = "higher_secondary"
    elif any(k in low for k in ("10th", "matric", "secondary", "10वीं", "ମ୍ୟାଟ୍ରିକ୍")):
        facts["education_level"] = "secondary"

    return {k: v for k, v in facts.items() if k in ALLOWED_PROFILE_FIELDS}


class LLMProvider(ABC):
    @abstractmethod
    def extract_profile(self, message: str, existing_profile: dict) -> dict:
        ...

    @abstractmethod
    def generate_answer(
        self,
        message: str,
        lang: str,
        profile: dict,
        eligibility: list[dict],
        next_question: dict | None,
        chunks: list[dict],
    ) -> str:
        ...


class MockProvider(LLMProvider):
    def extract_profile(self, message: str, existing_profile: dict) -> dict:
        return heuristic_extract_profile(message)

    def generate_answer(
        self,
        message: str,
        lang: str,
        profile: dict,
        eligibility: list[dict],
        next_question: dict | None,
        chunks: list[dict],
    ) -> str:
        eligible = [e for e in eligibility if e.get("status") == "ELIGIBLE"]
        need_info = [e for e in eligibility if e.get("status") == "NEED_INFO"]
        not_eligible = [e for e in eligibility if e.get("status") == "NOT_ELIGIBLE"]

        lines: list[str] = []
        if lang == "hi":
            lines.append(f"आपके प्रोफ़ाइल के आधार पर नियम इंजन ने **{len(eligible)} पात्र योजना(एँ)** पाई हैं (अतिरिक्त जानकारी आवश्यक: {len(need_info)}, अपात्र: {len(not_eligible)})।")
        elif lang == "or":
            lines.append(f"ଆପଣଙ୍କ ପ୍ରୋଫାଇଲ୍ ଅନୁଯାୟୀ ନିୟମ ଇଞ୍ଜିନ୍ **{len(eligible)}ଟି ଯୋଗ୍ୟ ଯୋଜନା** ଚିହ୍ନଟ କରିଛି (ଅଧିକ ସୂଚନା ଆବଶ୍ୟକ: {len(need_info)}, ଅଯୋଗ୍ୟ: {len(not_eligible)})।")
        else:
            lines.append(f"Based on our deterministic eligibility engine, you qualify for **{len(eligible)} scheme(s)** ({len(need_info)} need more info, {len(not_eligible)} not eligible).")

        if eligible:
            lines.append("")
            for item in eligible[:6]:
                name = (item.get("name") or {}).get(lang) or (item.get("name") or {}).get("en") or item.get("slug")
                benefit = (item.get("benefits") or {}).get(lang) or (item.get("benefits") or {}).get("en") or ""
                docs_list = [str(d).strip() for d in (item.get("documentsRequired") or []) if str(d).strip()][:4]
                if docs_list:
                    lines.append(f"- **{name}**: {benefit} (Docs: {', '.join(docs_list)})")
                else:
                    lines.append(f"- **{name}**: {benefit}")
        elif need_info:
            top_names = [
                (item.get("name") or {}).get(lang) or (item.get("name") or {}).get("en") or item.get("slug")
                for item in need_info[:3]
            ]
            lines.append("")
            if lang == "hi":
                lines.append(f"अतिरिक्त जानकारी मिलने पर इन योजनाओं की पुष्टि हो सकती है: {', '.join(f'**{n}**' for n in top_names)}।")
            elif lang == "or":
                lines.append(f"ଅଧିକ ତଥ୍ୟ ଦେଲେ ଏହି ଯୋଜନାଗୁଡ଼ିକ ଯାଞ୍ଚ ହୋଇପାରିବ: {', '.join(f'**{n}**' for n in top_names)}।")
            else:
                lines.append(f"Potentially relevant schemes awaiting details: {', '.join(f'**{n}**' for n in top_names)}.")

        if next_question and next_question.get("field"):
            field = next_question["field"]
            unlocked = next_question.get("schemesUnlocked", 0)
            q_text = FIELD_QUESTIONS.get(lang, FIELD_QUESTIONS["en"]).get(field, f"Please share your {field}.")
            lines.append("")
            if lang == "hi":
                lines.append(f"**अगला प्रश्न** ({unlocked} और योजनाओं की जांच के लिए): {q_text}")
            elif lang == "or":
                lines.append(f"**ପରବର୍ତ୍ତୀ ପ୍ରଶ୍ନ** (ଆଉ {unlocked}ଟି ଯୋଜନା ଯାଞ୍ଚ ପାଇଁ): {q_text}")
            else:
                lines.append(f"**Follow-up question** (unlocks {unlocked} more scheme(s)): {q_text}")

        return "\n".join(lines)


class HostedLLMProvider(LLMProvider):
    """Calls Gemini, Groq, or OpenAI REST APIs, with safe fallback to MockProvider on network/key issues."""

    def __init__(self, provider: str, api_key: str, model: str):
        self.provider = provider.lower()
        self.api_key = api_key
        self.model = model
        self.fallback = MockProvider()

    def _complete(self, system_prompt: str, user_prompt: str, json_mode: bool = False) -> str | None:
        if not self.api_key:
            return None
        try:
            with httpx.Client(timeout=20.0) as client:
                if self.provider == "gemini":
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.api_key}"
                    payload: dict = {
                        "contents": [{"role": "user", "parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}]
                    }
                    if json_mode:
                        payload["generationConfig"] = {"responseMimeType": "application/json"}
                    resp = client.post(url, json=payload)
                    resp.raise_for_status()
                    data = resp.json()
                    return data["candidates"][0]["content"]["parts"][0]["text"]
                else:
                    base_url = (
                        "https://api.groq.com/openai/v1/chat/completions"
                        if self.provider == "groq"
                        else "https://api.openai.com/v1/chat/completions"
                    )
                    headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
                    payload = {
                        "model": self.model,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.2,
                    }
                    if json_mode:
                        payload["response_format"] = {"type": "json_object"}
                    resp = client.post(base_url, headers=headers, json=payload)
                    resp.raise_for_status()
                    return resp.json()["choices"][0]["message"]["content"]
        except Exception:
            return None

    def extract_profile(self, message: str, existing_profile: dict) -> dict:
        sys_prompt = (
            "Extract citizen profile facts from the message as strict JSON using ONLY keys from: "
            + ", ".join(sorted(ALLOWED_PROFILE_FIELDS))
            + ". For strict upper-bound income like 'less than 5 lakhs' or 'below 500000', store 499999 (value - 1). "
            "Omit unknown keys. Return {} if none found."
        )
        raw = self._complete(sys_prompt, f"Existing: {json.dumps(existing_profile)}\nMessage: {message}", json_mode=True)
        if not raw:
            return self.fallback.extract_profile(message, existing_profile)
        try:
            parsed = json.loads(raw)
            cleaned = {k: v for k, v in parsed.items() if k in ALLOWED_PROFILE_FIELDS and v is not None}
            heuristic = self.fallback.extract_profile(message, existing_profile)
            if "annual_income" in heuristic:
                cleaned["annual_income"] = heuristic["annual_income"]
            return cleaned if cleaned else heuristic
        except Exception:
            return self.fallback.extract_profile(message, existing_profile)

    def generate_answer(
        self,
        message: str,
        lang: str,
        profile: dict,
        eligibility: list[dict],
        next_question: dict | None,
        chunks: list[dict],
    ) -> str:
        eligible = [e for e in eligibility if e.get("status") == "ELIGIBLE"][:8]
        sys_prompt = (
            f"You are SahayAI. Respond in language code '{lang}' (en=English, hi=Hindi, or=Odia). "
            "NEVER override or invent eligibility—ONLY report the deterministic rule engine statuses provided. "
            "Do NOT output empty '(Docs: )' or a separate 'Grounded Official References' list because sources are shown separately in the UI. "
            "If next_question is provided, ask it clearly at the end."
        )
        user_prompt = json.dumps(
            {
                "user_message": message,
                "profile": profile,
                "eligible_schemes": eligible,
                "next_question": next_question,
                "retrieved_chunks": chunks[:5],
            },
            ensure_ascii=False,
        )
        out = self._complete(sys_prompt, user_prompt, json_mode=False)
        return out if out else self.fallback.generate_answer(message, lang, profile, eligibility, next_question, chunks)


def get_llm_provider() -> LLMProvider:
    settings = get_settings()
    provider = settings.llm_provider.lower().strip()
    if provider in ("gemini", "groq", "openai") and settings.llm_api_key:
        return HostedLLMProvider(provider, settings.llm_api_key, settings.llm_model)
    return MockProvider()
