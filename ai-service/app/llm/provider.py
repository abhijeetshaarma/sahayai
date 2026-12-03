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
    },
}


def heuristic_extract_profile(message: str) -> dict:
    """Deterministic multilingual fact extractor used as fallback and validator."""
    low = message.lower()
    facts: dict = {}

    # Occupation
    if any(k in low for k in ("farmer", "kisan", "किसान", "ଚାଷୀ", "कृषक")):
        facts["occupation"] = "farmer"
    elif any(k in low for k in ("student", "छात्र", "छात्रा", "ଛାତ୍ର", "ଛାତ୍ରୀ", "college", "scholarship")):
        facts["occupation"] = "student"
    elif any(k in low for k in ("artisan", "carpenter", "weaver", "blacksmith", "कारीगर", "କାରିଗର")):
        facts["occupation"] = "artisan"
    elif any(k in low for k in ("unemployed", "बेरोजगार", "ବେକାର")):
        facts["occupation"] = "unemployed"
    elif any(k in low for k in ("self-employed", "self employed", "vendor", "business", "shop", "व्यवसाय", "ବ୍ୟବସାୟ")):
        facts["occupation"] = "self_employed"
    elif any(k in low for k in ("salaried", "job", "employee", "वेतनभोगी")):
        facts["occupation"] = "salaried"
    elif any(k in low for k in ("labourer", "laborer", "worker", "मजदूर", "ଶ୍ରମିକ")):
        facts["occupation"] = "labourer"

    # Gender
    if any(k in low for k in ("female", "woman", "women", "girl", "widow", "महिला", "औरत", "विधवा", "ମହିଳା", "ବିଧବା")):
        facts["gender"] = "female"
    elif re.search(r"\b(male|man|boy)\b", low) or "पुरुष" in low or "ପୁରୁଷ" in low:
        facts["gender"] = "male"

    # Marital status
    if any(k in low for k in ("widow", "widowed", "विधवा", "ବିଧବା")):
        facts["marital_status"] = "widowed"
    elif any(k in low for k in ("married", "विवाहित", "ବିବାହିତ")):
        facts["marital_status"] = "married"
    elif any(k in low for k in ("unmarried", "single", "अविवाहित")):
        facts["marital_status"] = "single"

    # State
    if any(k in low for k in ("odisha", "orissa", "ओडिशा", "ଓଡ଼ିଶା", "ଓଡିଶା", "bhubaneswar", "cuttack", "puri")):
        facts["state"] = "Odisha"

    # Social category
    for cat in ("SC", "ST", "OBC", "EWS", "GENERAL"):
        if re.search(rf"\b{cat.lower()}\b", low):
            facts["social_category"] = cat
            break

    # Disability
    if any(k in low for k in ("disabled", "disability", "divyang", "handicapped", "दिव्यांग", "ଦିବ୍ୟାଙ୍ଗ")):
        facts["disability"] = True

    # Land acres
    land_m = re.search(r"(\d+(?:\.\d+)?)\s*(?:acres?|acre|एकड़|ଏକର)", low)
    if land_m:
        facts["land_acres"] = float(land_m.group(1))
    elif any(k in low for k in ("landless", "भूमिहीन", "ଭୂମିହୀନ")):
        facts["land_acres"] = 0.0

    # Age
    age_m = re.search(r"(?:age(?:\s+is)?\s*|aged\s*|i am\s*|my age\s*[:=]?\s*)(\d{1,3})\b|(\d{1,3})\s*(?:years?\s*old|yrs|साल|वर्ष|ବର୍ଷ)", low)
    if age_m:
        val = int(age_m.group(1) or age_m.group(2))
        if 1 <= val <= 120:
            facts["age"] = val

    # Annual income
    lakh_m = re.search(r"(\d+(?:\.\d+)?)\s*(?:lakh|lac|लाख|ଲକ୍ଷ)", low)
    if lakh_m:
        facts["annual_income"] = int(float(lakh_m.group(1)) * 100000)
    else:
        inc_m = re.search(r"(?:income|earn|earning|salary|आय|ଆୟ)[^\d]{0,18}(\d{4,8})", low)
        if inc_m:
            facts["annual_income"] = int(inc_m.group(1))

    # Education
    if any(k in low for k in ("postgraduate", "masters", "m.tech", "msc", "ma ")):
        facts["education_level"] = "postgraduate"
    elif any(k in low for k in ("graduate", "b.tech", "btech", "bsc", "ba ", "college", "degree")):
        facts["education_level"] = "graduate"
    elif any(k in low for k in ("diploma", "iti")):
        facts["education_level"] = "iti_diploma"
    elif any(k in low for k in ("12th", "+2", "higher secondary")):
        facts["education_level"] = "higher_secondary"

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
                docs = ", ".join((item.get("documentsRequired") or [])[:4])
                lines.append(f"- **{name}**: {benefit} (Docs: {docs})")

        if chunks:
            lines.append("")
            if lang == "hi":
                lines.append("**दस्तावेज़ संदर्भ:**")
            elif lang == "or":
                lines.append("**ସରକାରୀ ଦଲିଲ ସୂତ୍ର:**")
            else:
                lines.append("**Grounded Official References:**")
            for ch in chunks[:3]:
                snippet = (ch.get("content") or "")[:180].strip()
                lines.append(f"- [{ch.get('source_file')}, p.{ch.get('page')}]: {snippet}...")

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
            + ". Omit unknown keys. Return {} if none found."
        )
        raw = self._complete(sys_prompt, f"Existing: {json.dumps(existing_profile)}\nMessage: {message}", json_mode=True)
        if not raw:
            return self.fallback.extract_profile(message, existing_profile)
        try:
            parsed = json.loads(raw)
            cleaned = {k: v for k, v in parsed.items() if k in ALLOWED_PROFILE_FIELDS and v is not None}
            if not cleaned:
                return self.fallback.extract_profile(message, existing_profile)
            return cleaned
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
            "Cite retrieved official document sources as [source_file, p.page]. "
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
