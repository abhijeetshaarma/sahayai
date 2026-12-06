"""Generates curated 36 Central & Odisha government schemes seed data, docs/data-sources.md,
multi-page guideline PDFs in data/raw_pdfs/, and data/eval_questions.json.
"""
from __future__ import annotations

import json
from pathlib import Path

import fitz  # PyMuPDF
from pan_india_catalog import PAN_INDIA_SCHEMES

ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "data"
RAW_PDFS_DIR = DATA_DIR / "raw_pdfs"
DOCS_DIR = ROOT / "docs"

SCHEMES = [
    # --- FARMERS (6) ---
    {
        "slug": "pm-kisan",
        "name": {
            "en": "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
            "hi": "प्रधानमंत्री किसान सम्मान निधि (पीएम-किसान)",
            "or": "ପ୍ରଧାନମନ୍ତ୍ରୀ କିଷାନ ସମ୍ମାନ ନିଧି (PM-KISAN)"
        },
        "category": "farmer",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Direct income support of Rs. 6,000 per year in three equal installments of Rs. 2,000 directly into Aadhaar-seeded bank accounts.",
            "hi": "प्रत्येक वर्ष 6,000 रुपये की सीधी आय सहायता तीन समान किस्तों (2,000 रुपये प्रति किस्त) में बैंक खाते में।",
            "or": "ବାର୍ଷିକ ୬,୦୦୦ ଟଙ୍କା ସିଧାସଳଖ ଆର୍ଥିକ ସହାୟତା ତିନୋଟି ସମାନ କିସ୍ତିରେ (୨,୦୦୦ ଟଙ୍କା ପ୍ରତି କିସ୍ତି) ବ୍ୟାଙ୍କ ଖାତାରେ ପ୍ରଦାନ |"
        },
        "documents_required": ["Aadhaar Card", "Land Ownership Record (RoR / Khatauni)", "Bank Passbook (Aadhaar-seeded)", "Mobile Number"],
        "deadline": "2026-12-31",
        "apply_url": "https://pmkisan.gov.in/",
        "source_url": "https://pmkisan.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "occupation", "op": "eq", "value": "farmer"},
                {"field": "land_acres", "op": "gt", "value": 0},
                {"field": "annual_income", "op": "lte", "value": 250000}
            ]
        },
        "details": "PM-KISAN is a Central Sector scheme by the Ministry of Agriculture & Farmers Welfare providing Rs. 6,000 annually to landholding farmer families across India, excluding institutional landholders and income tax payers."
    },
    {
        "slug": "cm-kisan-odisha",
        "name": {
            "en": "CM-KISAN Yojana (Odisha)",
            "hi": "सीएम-किसान योजना (ओडिशा)",
            "or": "ମୁଖ୍ୟମନ୍ତ୍ରୀ କିଷାନ ଯୋଜନା (ଓଡ଼ିଶା)"
        },
        "category": "farmer",
        "level": "STATE",
        "state": "Odisha",
        "benefits": {
            "en": "Rs. 4,000 per year in two installments (Rs. 2,000 each for Kharif and Rabi) for small and marginal farmers; Rs. 12,500 livelihood grant for landless agricultural households.",
            "hi": "ओडिशा के छोटे और सीमांत किसानों को प्रति वर्ष 4,000 रुपये दो किस्तों में; भूमिहीन कृषि परिवारों को 12,500 रुपये सहायता।",
            "or": "ଓଡ଼ିଶାର କ୍ଷୁଦ୍ର ଓ ନାମମାତ୍ର ଚାଷୀଙ୍କୁ ଖରିଫ ଓ ରବି ଋତୁରେ ୨,୦୦୦ ଟଙ୍କା ଲେଖାଏଁ ବାର୍ଷିକ ୪,୦୦୦ ଟଙ୍କା ସହାୟତା |"
        },
        "documents_required": ["Aadhaar Card", "Odisha Resident Certificate / Ration Card", "Record of Rights (RoR / Patta)", "Bank Account Details"],
        "deadline": "2026-11-30",
        "apply_url": "https://cmkisan.odisha.gov.in/",
        "source_url": "https://agri.odisha.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Odisha"},
                {"field": "occupation", "op": "in", "value": ["farmer", "labourer"]},
                {"field": "land_acres", "op": "lte", "value": 5},
                {"field": "annual_income", "op": "lte", "value": 200000}
            ]
        },
        "details": "CM-KISAN Odisha replaces and expands KALIA assistance to support small and marginal farmers (up to 5 acres) and landless agricultural households in Odisha across Kharif and Rabi seasons."
    },
    {
        "slug": "pmfby",
        "name": {
            "en": "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
            "hi": "प्रधानमंत्री फसल बीमा योजना (पीएमएफबीवाई)",
            "or": "ପ୍ରଧାନମନ୍ତ୍ରୀ ଫସଲ ବୀମା ଯୋଜନା (PMFBY)"
        },
        "category": "farmer",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Comprehensive crop insurance covering yield loss from natural calamities, pests, and post-harvest losses at nominal 1.5%–2% farmer premium.",
            "hi": "प्राकृतिक आपदाओं और कीटों से फसल नुकसान पर 1.5% से 2% के न्यूनतम प्रीमियम पर व्यापक फसल बीमा।",
            "or": "ପ୍ରାକୃତିକ ବିପର୍ଯ୍ୟୟ ଓ ରୋଗପୋକ ଯୋଗୁଁ ଫସଲ କ୍ଷତି ପାଇଁ ୧.୫% ରୁ ୨% ସର୍ବନିମ୍ନ ପ୍ରିମିୟମରେ ଫସଲ ବୀମା ସୁରକ୍ଷା |"
        },
        "documents_required": ["Aadhaar Card", "Land Possession / Sowing Certificate", "Bank Account Passbook", "Khasra / Khatauni Number"],
        "deadline": "2026-07-31",
        "apply_url": "https://pmfby.gov.in/",
        "source_url": "https://pmfby.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "occupation", "op": "eq", "value": "farmer"},
                {"field": "land_acres", "op": "gt", "value": 0}
            ]
        },
        "details": "PMFBY protects farmers against pre-sowing to post-harvest crop losses due to non-preventable natural risks. Farmer premium is capped at 2% for Kharif and 1.5% for Rabi crops."
    },
    {
        "slug": "pm-kmy",
        "name": {
            "en": "Pradhan Mantri Kisan Maandhan Yojana (PM-KMY)",
            "hi": "प्रधानमंत्री किसान मानधन योजना (पीएम-केएमवाई)",
            "or": "ପ୍ରଧାନମନ୍ତ୍ରୀ କିଷାନ ମାନଧନ ଯୋଜନା (PM-KMY)"
        },
        "category": "farmer",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Guaranteed monthly pension of Rs. 3,000 after attaining age 60 for small and marginal farmers aged 18–40.",
            "hi": "18 से 40 वर्ष के छोटे और सीमांत किसानों को 60 वर्ष की आयु के बाद 3,000 रुपये मासिक पेंशन।",
            "or": "୧୮ ରୁ ୪୦ ବର୍ଷ ବୟସର କ୍ଷୁଦ୍ର ଓ ନାମମାତ୍ର ଚାଷୀଙ୍କୁ ୬୦ ବର୍ଷ ପରେ ମାସିକ ୩,୦୦୦ ଟଙ୍କା ନିଶ୍ଚିତ ପେନସନ |"
        },
        "documents_required": ["Aadhaar Card", "Savings Bank Account / PM-KISAN Account", "Land Record (up to 2 hectares / ~5 acres)", "Age Proof"],
        "deadline": None,
        "apply_url": "https://maandhan.in/",
        "source_url": "https://pmkmy.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "occupation", "op": "eq", "value": "farmer"},
                {"field": "age", "op": "between", "value": [18, 40]},
                {"field": "land_acres", "op": "lte", "value": 5}
            ]
        },
        "details": "Voluntary and contributory pension scheme for small and marginal farmers between 18 and 40 years holding cultivable land up to 2 hectares (~5 acres), matched equally by the Central Government."
    },
    {
        "slug": "kisan-credit-card",
        "name": {
            "en": "Kisan Credit Card (KCC) Scheme",
            "hi": "किसान क्रेडिट कार्ड (केसीसी) योजना",
            "or": "କିଷାନ କ୍ରେଡିଟ୍ କାର୍ଡ (KCC) ଯୋଜନା"
        },
        "category": "farmer",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Short-term crop and working capital credit at an effective 4% interest rate (with 3% prompt repayment subvention) up to Rs. 3 lakh.",
            "hi": "समय पर पुनर्भुगतान पर 4% प्रभावी ब्याज दर पर 3 लाख रुपये तक का अल्पकालिक कृषि ऋण।",
            "or": "ଠିକ୍ ସମୟରେ ପରିଶୋଧ କଲେ ୪% ସୁଧ ହାରରେ ୩ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ସ୍ୱଳ୍ପକାଳୀନ କୃଷି ଋଣ |"
        },
        "documents_required": ["Aadhaar Card", "Land Records (RoR)", "Passport-size Photograph", "Bank Account Application Form"],
        "deadline": None,
        "apply_url": "https://www.myscheme.gov.in/schemes/kcc",
        "source_url": "https://agricoop.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "occupation", "op": "eq", "value": "farmer"},
                {"field": "age", "op": "between", "value": [18, 75]},
                {"field": "land_acres", "op": "gt", "value": 0}
            ]
        },
        "details": "Provides timely and adequate credit to farmers for cultivation needs, post-harvest expenses, and allied animal husbandry/fisheries activities."
    },
    {
        "slug": "balaram-odisha",
        "name": {
            "en": "BALARAM Scheme (Odisha Landless Farmer Credit)",
            "hi": "बलराम योजना (ओडिशा भूमिहीन किसान ऋण)",
            "or": "ବଳରାମ ଯୋଜନା (ଓଡ଼ିଶା ଭୂମିହୀନ ଚାଷୀ ଋଣ)"
        },
        "category": "farmer",
        "level": "STATE",
        "state": "Odisha",
        "benefits": {
            "en": "Collateral-free agricultural credit up to Rs. 1.60 lakh per Joint Liability Group (JLG) for landless cultivators and sharecroppers in Odisha.",
            "hi": "ओडिशा के भूमिहीन किसानों और बटाईदारों को संयुक्त देयता समूह के माध्यम से 1.60 लाख रुपये तक बिना गारंटी ऋण।",
            "or": "ଓଡ଼ିଶାର ଭୂମିହୀନ ଚାଷୀ ଓ ଭାଗଚାଷୀଙ୍କୁ ଯୁଗ୍ମ ଦାୟିତ୍ୱ ଗୋଷ୍ଠୀ (JLG) ମାଧ୍ୟମରେ ୧.୬୦ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ବିନା ବନ୍ଧକ କୃଷି ଋଣ |"
        },
        "documents_required": ["Aadhaar Card", "JLG Membership Certificate", "Krushak Sathi Recommendation", "Bank Passbook"],
        "deadline": None,
        "apply_url": "https://agri.odisha.gov.in/",
        "source_url": "https://agri.odisha.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Odisha"},
                {"field": "occupation", "op": "in", "value": ["farmer", "labourer"]},
                {"field": "land_acres", "op": "lte", "value": 1}
            ]
        },
        "details": "Jointly implemented by Odisha Agriculture Department and NABARD to provide institutional credit to landless sharecroppers via Village Agricultural Workers and Krushak Sathis."
    },

    # --- STUDENTS (5) ---
    {
        "slug": "pm-vidyalaxmi",
        "name": {
            "en": "PM-Vidyalaxmi Education Loan Scheme",
            "hi": "पीएम-विद्यालक्ष्मी शिक्षा ऋण योजना",
            "or": "ପିଏମ୍-ବିଦ୍ୟାଲକ୍ଷ୍ମୀ ଶିକ୍ଷା ଋଣ ଯୋଜନା"
        },
        "category": "student",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Collateral-free, guarantor-free education loans with 3% interest subvention for students from families with annual income up to Rs. 8 lakh.",
            "hi": "8 लाख रुपये तक की वार्षिक आय वाले परिवारों के छात्रों को 3% ब्याज अनुदान के साथ बिना गारंटी शिक्षा ऋण।",
            "or": "ବାର୍ଷିକ ୮ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ଆୟ ଥିବା ପରିବାରର ଛାତ୍ରଛାତ୍ରୀଙ୍କୁ ୩% ସୁଧ ରିହାତି ସହିତ ବିନା ବନ୍ଧକ ଶିକ୍ଷା ଋଣ |"
        },
        "documents_required": ["Aadhaar Card", "Admission Letter from Higher Education Institution", "Income Certificate", "Previous Marksheets"],
        "deadline": None,
        "apply_url": "https://pmvidyalaxmi.co.in/",
        "source_url": "https://www.education.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "occupation", "op": "eq", "value": "student"},
                {"field": "education_level", "op": "in", "value": ["higher_secondary", "graduate", "postgraduate", "iti_diploma"]},
                {"field": "annual_income", "op": "lte", "value": 800000}
            ]
        },
        "details": "Supports meritorious students admitted to Quality Higher Educational Institutions (QHEIs) with 75% credit guarantee up to Rs. 7.5 lakh and 3% interest subvention for loans up to Rs. 10 lakh."
    },
    {
        "slug": "nsp-post-matric-sc",
        "name": {
            "en": "Post-Matric Scholarship for SC Students",
            "hi": "अनुसूचित जाति के छात्रों के लिए पोस्ट-मैट्रिक छात्रवृत्ति",
            "or": "ଅନୁସୂଚିତ ଜାତି ଛାତ୍ରଛାତ୍ରୀଙ୍କ ପାଇଁ ପୋଷ୍ଟ-ମ୍ୟାଟ୍ରିକ୍ ଛାତ୍ରବୃତ୍ତି"
        },
        "category": "student",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Full tuition/compulsory non-refundable fees reimbursement plus academic allowance for SC students with family income up to Rs. 2.50 lakh.",
            "hi": "2.50 लाख रुपये तक की पारिवारिक आय वाले अनुसूचित जाति के छात्रों को पूर्ण शुल्क प्रतिपूर्ति एवं शैक्षणिक भत्ता।",
            "or": "୨.୫୦ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ବାର୍ଷିକ ଆୟ ଥିବା SC ଛାତ୍ରଛାତ୍ରୀଙ୍କୁ ସମ୍ପୂର୍ଣ୍ଣ ପାଠ୍ୟକ୍ରମ ଫି ଏବଂ ଶିକ୍ଷା ଭତ୍ତା |"
        },
        "documents_required": ["Aadhaar Card", "SC Caste Certificate", "Family Income Certificate", "Bonafide Student Certificate", "Bank Passbook"],
        "deadline": "2026-10-31",
        "apply_url": "https://scholarships.gov.in/",
        "source_url": "https://socialjustice.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "occupation", "op": "eq", "value": "student"},
                {"field": "social_category", "op": "eq", "value": "SC"},
                {"field": "annual_income", "op": "lte", "value": 250000},
                {"field": "education_level", "op": "in", "value": ["higher_secondary", "graduate", "postgraduate", "iti_diploma"]}
            ]
        },
        "details": "Centrally Sponsored Scheme enabling Scheduled Caste students pursuing post-matriculation courses to complete higher education through DBT fee and maintenance allowances."
    },
    {
        "slug": "nsp-post-matric-st",
        "name": {
            "en": "Post-Matric Scholarship for ST Students",
            "hi": "अनुसूचित जनजाति के छात्रों के लिए पोस्ट-मैट्रिक छात्रवृत्ति",
            "or": "ଅନୁସୂଚିତ ଜନଜାତି ଛାତ୍ରଛାତ୍ରୀଙ୍କ ପାଇଁ ପୋଷ୍ଟ-ମ୍ୟାଟ୍ରିକ୍ ଛାତ୍ରବୃତ୍ତି"
        },
        "category": "student",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Tuition fee coverage and monthly maintenance stipend (hosteller/day scholar) for ST students with annual parental income up to Rs. 2.50 lakh.",
            "hi": "2.50 लाख रुपये तक आय वाले अनुसूचित जनजाति छात्रों को शुल्क प्रतिपूर्ति एवं मासिक निर्वाह भत्ता।",
            "or": "୨.୫୦ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ଆୟ ଥିବା ST ଛାତ୍ରଛାତ୍ରୀଙ୍କୁ ଫି ଛାଡ଼ ଓ ମାସିକ ଭତ୍ତା |"
        },
        "documents_required": ["Aadhaar Card", "ST Tribe Certificate", "Income Certificate", "Previous Year Marksheet", "Institution Verification"],
        "deadline": "2026-10-31",
        "apply_url": "https://scholarships.gov.in/",
        "source_url": "https://tribal.nic.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "occupation", "op": "eq", "value": "student"},
                {"field": "social_category", "op": "eq", "value": "ST"},
                {"field": "annual_income", "op": "lte", "value": 250000},
                {"field": "education_level", "op": "in", "value": ["higher_secondary", "graduate", "postgraduate", "iti_diploma"]}
            ]
        },
        "details": "Administered by the Ministry of Tribal Affairs through NSP and State portals to support ST students in +2, ITI, degree, and postgraduate programmes."
    },
    {
        "slug": "gopabandhu-sikhya-odisha",
        "name": {
            "en": "Odisha State Post-Matric & Higher Education Scholarship",
            "hi": "ओडिशा राज्य पोस्ट-मैट्रिक एवं उच्च शिक्षा छात्रवृत्ति",
            "or": "ଓଡ଼ିଶା ରାଜ୍ୟ ପୋଷ୍ଟ-ମ୍ୟାଟ୍ରିକ୍ ଏବଂ ଉଚ୍ଚ ଶିକ୍ଷା ଛାତ୍ରବୃତ୍ତି"
        },
        "category": "student",
        "level": "STATE",
        "state": "Odisha",
        "benefits": {
            "en": "Annual financial scholarship of Rs. 9,000–Rs. 15,000 for economically weaker college and university students domiciled in Odisha.",
            "hi": "ओडिशा के आर्थिक रूप से कमजोर कॉलेज एवं विश्वविद्यालय छात्रों को 9,000 से 15,000 रुपये वार्षिक छात्रवृत्ति।",
            "or": "ଓଡ଼ିଶାର ଆର୍ଥିକ ଦୁର୍ବଳ ଶ୍ରେଣୀର କଲେଜ ଓ ବିଶ୍ୱବିଦ୍ୟାଳୟ ଛାତ୍ରଛାତ୍ରୀଙ୍କୁ ବାର୍ଷିକ ୯,୦୦୦ ରୁ ୧୫,୦୦୦ ଟଙ୍କା ଛାତ୍ରବୃତ୍ତି |"
        },
        "documents_required": ["Aadhaar Card", "Odisha Domicile Certificate", "Income Certificate", "College ID / Admission Receipt", "Bank Passbook"],
        "deadline": "2026-11-15",
        "apply_url": "https://scholarship.odisha.gov.in/",
        "source_url": "https://scholarship.odisha.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Odisha"},
                {"field": "occupation", "op": "eq", "value": "student"},
                {"field": "annual_income", "op": "lte", "value": 250000},
                {"field": "education_level", "op": "in", "value": ["higher_secondary", "graduate", "postgraduate"]}
            ]
        },
        "details": "Delivered via the unified Odisha State Scholarship Portal supporting undergraduate, postgraduate, and technical students across all 30 districts of Odisha."
    },
    {
        "slug": "krushi-vidya-nidhi-odisha",
        "name": {
            "en": "Krushi Vidya Nidhi (KALIA) Scholarship, Odisha",
            "hi": "कृषि विद्या निधि (कालिया) छात्रवृत्ति, ओडिशा",
            "or": "କୃଷି ବିଦ୍ୟା ନିଧି (କାଳିଆ) ଛାତ୍ରବୃତ୍ତି, ଓଡ଼ିଶା"
        },
        "category": "student",
        "level": "STATE",
        "state": "Odisha",
        "benefits": {
            "en": "Full course fee, hostel, and mess support for children of eligible Odisha farmers pursuing professional/technical degree or diploma courses.",
            "hi": "ओडिशा के पात्र किसानों के बच्चों को तकनीकी/व्यावसायिक डिग्री या डिप्लोमा के लिए पूर्ण शुल्क व छात्रावास सहायता।",
            "or": "ଓଡ଼ିଶାର ଯୋଗ୍ୟ ଚାଷୀ ପରିବାରର ପିଲାମାନଙ୍କୁ ବୈଷୟିକ ଓ ଉଚ୍ଚଶିକ୍ଷା ପାଇଁ ସମ୍ପୂର୍ଣ୍ଣ ପାଠ୍ୟକ୍ରମ ଓ ହଷ୍ଟେଲ ଖର୍ଚ୍ଚ |"
        },
        "documents_required": ["Aadhaar Card", "Parent Farmer ID / Ration Card", "Admission Proof in Govt/Recognized Institution", "Bank Account"],
        "deadline": "2026-11-30",
        "apply_url": "https://scholarship.odisha.gov.in/",
        "source_url": "https://agri.odisha.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Odisha"},
                {"field": "occupation", "op": "eq", "value": "student"},
                {"field": "annual_income", "op": "lte", "value": 250000},
                {"field": "education_level", "op": "in", "value": ["graduate", "postgraduate", "iti_diploma"]}
            ]
        },
        "details": "State technical & professional education scholarship in Odisha ensuring financial barriers do not stop rural youth from pursuing engineering, medical, agriculture, or ITI/diploma studies."
    },

    # --- WOMEN (6) ---
    {
        "slug": "subhadra-yojana-odisha",
        "name": {
            "en": "Subhadra Yojana (Odisha)",
            "hi": "सुभद्रा योजना (ओडिशा)",
            "or": "ସୁଭଦ୍ରା ଯୋଜନା (ଓଡ଼ିଶା)"
        },
        "category": "women",
        "level": "STATE",
        "state": "Odisha",
        "benefits": {
            "en": "Rs. 10,000 per year (Rs. 5,000 on Rakhi Purnima and Rs. 5,000 on International Women's Day) for 5 years totaling Rs. 50,000 via DBT.",
            "hi": "ओडिशा की पात्र महिलाओं को 5 वर्षों तक प्रति वर्ष 10,000 रुपये (दो किस्तों में 5,000-5,000 रुपये) कुल 50,000 रुपये डीबीटी सहायता।",
            "or": "ଓଡ଼ିଶାର ଯୋଗ୍ୟ ମହିଳାମାନଙ୍କୁ ୫ ବର୍ଷ ପାଇଁ ବାର୍ଷିକ ୧୦,୦୦୦ ଟଙ୍କା (ଦୁଇଟି କିସ୍ତିରେ ୫,୦୦୦ ଟଙ୍କା ଲେଖାଏଁ) ମୋଟ ୫୦,୦୦୦ ଟଙ୍କା |"
        },
        "documents_required": ["Aadhaar Card (linked to mobile)", "Odisha Resident Proof / Ration Card", "Single-holder Aadhaar-enabled Bank Account"],
        "deadline": None,
        "apply_url": "https://subhadra.odisha.gov.in/",
        "source_url": "https://subhadra.odisha.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Odisha"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "between", "value": [21, 60]},
                {"field": "annual_income", "op": "lte", "value": 250000}
            ]
        },
        "details": "Flagship women empowerment DBT scheme of the Government of Odisha for women aged 21–60 from economically weaker households (non-taxpayer, non-government regular employees)."
    },
    {
        "slug": "lakhpati-didi",
        "name": {
            "en": "Lakhpati Didi (NRLM SHG Livelihood Scheme)",
            "hi": "लखपति दीदी (एनआरएलएम स्वयं सहायता समूह योजना)",
            "or": "ଲକ୍ଷପତି ଦିଦି (NRLM ସ୍ୱୟଂ ସହାୟକ ଗୋଷ୍ଠୀ ଯୋଜନା)"
        },
        "category": "women",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Skill training, revolving fund, and low-interest enterprise credit up to Rs. 5 lakh through Women Self Help Groups to achieve Rs. 1 lakh+ annual income.",
            "hi": "महिला स्वयं सहायता समूहों के माध्यम से कौशल प्रशिक्षण और 5 लाख रुपये तक कम ब्याज उद्यम ऋण।",
            "or": "ମହିଳା ସ୍ୱୟଂ ସହାୟକ ଗୋଷ୍ଠୀ ମାଧ୍ୟମରେ ଦକ୍ଷତା ତାଲିମ ଏବଂ ୫ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ସ୍ୱଳ୍ପ ସୁଧ ଉଦ୍ୟୋଗ ଋଣ |"
        },
        "documents_required": ["Aadhaar Card", "SHG Membership ID", "Bank Passbook", "Micro-Enterprise Business Plan"],
        "deadline": None,
        "apply_url": "https://aajeevika.gov.in/",
        "source_url": "https://aajeevika.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "between", "value": [18, 60]},
                {"field": "annual_income", "op": "lte", "value": 300000}
            ]
        },
        "details": "Deendayal Antyodaya Yojana - NRLM initiative empowering rural women SHG members with diversified livelihoods, digital financial literacy, and credit linkage."
    },
    {
        "slug": "pmmvy",
        "name": {
            "en": "Pradhan Mantri Matru Vandana Yojana (PMMVY)",
            "hi": "प्रधानमंत्री मातृ वंदना योजना (पीएमएमवीवाई)",
            "or": "ପ୍ରଧାନମନ୍ତ୍ରୀ ମାତୃ ବନ୍ଦନା ଯୋଜନା (PMMVY)"
        },
        "category": "women",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Cash incentive of Rs. 5,000 for first live child and Rs. 6,000 for second child (if girl) to support nutrition and wage loss during pregnancy.",
            "hi": "पहले बच्चे पर 5,000 रुपये तथा दूसरी संतान (बालिका होने पर) 6,000 रुपये मातृत्व पोषण सहायता।",
            "or": "ପ୍ରଥମ ସନ୍ତାନ ପାଇଁ ୫,୦୦୦ ଟଙ୍କା ଏବଂ ଦ୍ୱିତୀୟ କନ୍ୟା ସନ୍ତାନ ପାଇଁ ୬,୦୦୦ ଟଙ୍କା ମାତୃତ୍ୱ ପୋଷଣ ସହାୟତା |"
        },
        "documents_required": ["Aadhaar Card", "MCP (Mother & Child Protection) Card", "Bank/Post Office Account", "Income / Eligibility Self-Declaration"],
        "deadline": None,
        "apply_url": "https://pmmvy.wcd.gov.in/",
        "source_url": "https://wcd.nic.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "between", "value": [19, 45]},
                {"field": "annual_income", "op": "lte", "value": 800000}
            ]
        },
        "details": "Centrally sponsored maternity benefit programme implemented through Anganwadi centres and health facilities to improve maternal and infant health."
    },
    {
        "slug": "pmuy-ujjwala",
        "name": {
            "en": "Pradhan Mantri Ujjwala Yojana (PMUY 2.0)",
            "hi": "प्रधानमंत्री उज्ज्वला योजना (पीएमयूवाई 2.0)",
            "or": "ପ୍ରଧାନମନ୍ତ୍ରୀ ଉଜ୍ଜ୍ୱଳା ଯୋଜନା (PMUY 2.0)"
        },
        "category": "women",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Deposit-free LPG connection with free first refill and stove plus Rs. 300 per cylinder targeted subsidy for eligible adult women.",
            "hi": "पात्र महिलाओं को बिना जमानत मुफ्त एलपीजी गैस कनेक्शन, पहला रिफिल, चूल्हा और प्रति सिलेंडर 300 रुपये सब्सिडी।",
            "or": "ଯୋଗ୍ୟ ମହିଳାମାନଙ୍କୁ ବିନା ଜମାନତରେ ମାଗଣା LPG ଗ୍ୟାସ୍ ସଂଯୋଗ, ପ୍ରଥମ ରିଫିଲ୍ ଓ ଚୁଲା ସହିତ ସିଲିଣ୍ଡର ପିଛା ୩୦୦ ଟଙ୍କା ସବସିଡି |"
        },
        "documents_required": ["Aadhaar Card", "Ration Card / SECC / BPL Proof", "Bank Passbook", "Self-Declaration for Migrant Households"],
        "deadline": None,
        "apply_url": "https://pmuy.gov.in/",
        "source_url": "https://pmuy.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "gte", "value": 18},
                {"field": "annual_income", "op": "lte", "value": 200000}
            ]
        },
        "details": "Provides clean cooking fuel to adult women of poor households without an existing LPG connection across rural and urban India."
    },
    {
        "slug": "mamata-odisha",
        "name": {
            "en": "MAMATA Conditional Cash Transfer Scheme (Odisha)",
            "hi": "ममता योजना (ओडिशा मातृ एवं शिशु पोषण सहायता)",
            "or": "ମମତା ଯୋଜନା (ଓଡ଼ିଶା)"
        },
        "category": "women",
        "level": "STATE",
        "state": "Odisha",
        "benefits": {
            "en": "Rs. 10,000 conditional cash transfer to pregnant and lactating women in Odisha to promote maternal nutrition and child immunization.",
            "hi": "ओडिशा में गर्भवती और स्तनपान कराने वाली महिलाओं को पोषण व टीकाकरण के लिए 10,000 रुपये नकद सहायता।",
            "or": "ଓଡ଼ିଶାର ଗର୍ଭବତୀ ଓ ପ୍ରସୂତି ମହିଳାଙ୍କୁ ପୋଷଣ ଓ ଟୀକାକରଣ ପାଇଁ ୧୦,୦୦୦ ଟଙ୍କା ଆର୍ଥିକ ସହାୟତା |"
        },
        "documents_required": ["Aadhaar Card", "Anganwadi Registration / MCP Card", "Bank Passbook", "Odisha Residence Proof"],
        "deadline": None,
        "apply_url": "https://wcd.odisha.gov.in/",
        "source_url": "https://wcd.odisha.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Odisha"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "gte", "value": 19},
                {"field": "annual_income", "op": "lte", "value": 250000}
            ]
        },
        "details": "Odisha State conditional cash transfer scheme delivered via Anganwadi Centres ensuring antenatal care, institutional delivery, and infant immunization."
    },
    {
        "slug": "madhubabu-widow-odisha",
        "name": {
            "en": "Madhu Babu Pension Yojana - Widow Assistance (Odisha)",
            "hi": "मधु बाबू पेंशन योजना - विधवा सहायता (ओडिशा)",
            "or": "ମଧୁ ବାବୁ ପେନସନ ଯୋଜନା - ବିଧବା ସହାୟତା (ଓଡ଼ିଶା)"
        },
        "category": "women",
        "level": "STATE",
        "state": "Odisha",
        "benefits": {
            "en": "Monthly social security pension of Rs. 1,000 (Rs. 1,200 for age 80+) for widows and destitute women domiciled in Odisha.",
            "hi": "ओडिशा की विधवा और निराश्रित महिलाओं को 1,000 रुपये (80+ आयु के लिए 1,200 रुपये) मासिक पेंशन।",
            "or": "ଓଡ଼ିଶାର ବିଧବା ଓ ଅସହାୟ ମହିଳାଙ୍କୁ ମାସିକ ୧,୦୦୦ ଟଙ୍କା (୮୦ ବର୍ଷରୁ ଅଧିକ ହେଲେ ୧,୨୦୦ ଟଙ୍କା) ପେନସନ |"
        },
        "documents_required": ["Aadhaar Card", "Husband Death Certificate", "Income Certificate", "Odisha Residence Certificate", "Bank Account"],
        "deadline": None,
        "apply_url": "https://ssepd.odisha.gov.in/",
        "source_url": "https://ssepd.odisha.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Odisha"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "marital_status", "op": "eq", "value": "widowed"},
                {"field": "annual_income", "op": "lte", "value": 120000}
            ]
        },
        "details": "Social Security & Empowerment of Persons with Disabilities Department (SSEPD) Odisha pension for widows, unmarried women above 30, and destitute women."
    },

    # --- SENIOR CITIZENS (5) ---
    {
        "slug": "ignoa-pension",
        "name": {
            "en": "Indira Gandhi National Old Age Pension Scheme (IGNOAPS)",
            "hi": "इंदिरा गांधी राष्ट्रीय वृद्धावस्था पेंशन योजना",
            "or": "ଇନ୍ଦିରା ଗାନ୍ଧୀ ଜାତୀୟ ବାର୍ଦ୍ଧକ୍ୟ ପେନସନ ଯୋଜନା (IGNOAPS)"
        },
        "category": "senior_citizen",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Monthly central pension (augmented with state top-up) for BPL senior citizens aged 60 and above.",
            "hi": "60 वर्ष और उससे अधिक आयु के बीपीएल वरिष्ठ नागरिकों को मासिक केंद्रीय वृद्धावस्था पेंशन।",
            "or": "୬୦ ବର୍ଷ ବା ତଦୁର୍ଦ୍ଧ୍ୱ ଦାରିଦ୍ର୍ୟ ସୀମାରେଖା ତଳର ବରିଷ୍ଠ ନାଗରିକଙ୍କୁ ମାସିକ ବାର୍ଦ୍ଧକ୍ୟ ପେନସନ |"
        },
        "documents_required": ["Aadhaar Card", "Age Proof (Birth / Voter / School Certificate)", "BPL / Income Certificate", "Bank Passbook"],
        "deadline": None,
        "apply_url": "https://nsap.nic.in/",
        "source_url": "https://nsap.nic.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "age", "op": "gte", "value": 60},
                {"field": "annual_income", "op": "lte", "value": 120000}
            ]
        },
        "details": "Part of the National Social Assistance Programme (NSAP) by the Ministry of Rural Development providing basic old-age income security to BPL elders."
    },
    {
        "slug": "madhu-babu-old-age-odisha",
        "name": {
            "en": "Madhu Babu Pension Yojana - Old Age (Odisha)",
            "hi": "मधु बाबू पेंशन योजना - वृद्धावस्था (ओडिशा)",
            "or": "ମଧୁ ବାବୁ ପେନସନ ଯୋଜନା - ବାର୍ଦ୍ଧକ୍ୟ (ଓଡ଼ିଶା)"
        },
        "category": "senior_citizen",
        "level": "STATE",
        "state": "Odisha",
        "benefits": {
            "en": "Monthly state pension of Rs. 1,000 for ages 60–79 and Rs. 1,200 for ages 80+ in Odisha.",
            "hi": "ओडिशा में 60–79 वर्ष के लिए 1,000 रुपये तथा 80+ आयु के लिए 1,200 रुपये मासिक राज्य पेंशन।",
            "or": "ଓଡ଼ିଶାରେ ୬୦-୭୯ ବର୍ଷ ପାଇଁ ମାସିକ ୧,୦୦୦ ଟଙ୍କା ଏବଂ ୮୦+ ବର୍ଷ ପାଇଁ ୧,୨୦୦ ଟଙ୍କା ପେନସନ |"
        },
        "documents_required": ["Aadhaar Card", "Age Proof (60+)", "Income Certificate (< Rs. 1.2 lakh)", "Odisha Domicile Proof"],
        "deadline": None,
        "apply_url": "https://ssepd.odisha.gov.in/",
        "source_url": "https://ssepd.odisha.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Odisha"},
                {"field": "age", "op": "gte", "value": 60},
                {"field": "annual_income", "op": "lte", "value": 120000}
            ]
        },
        "details": "Odisha's flagship state social security pension providing monthly DBT/Gram Panchayat cash assistance to elderly citizens."
    },
    {
        "slug": "rashtriya-vayoshri",
        "name": {
            "en": "Rashtriya Vayoshri Yojana (RVY)",
            "hi": "राष्ट्रीय वयोश्री योजना (आरवीवाई)",
            "or": "ରାଷ୍ଟ୍ରୀୟ ବୟୋଶ୍ରୀ ଯୋଜନା (RVY)"
        },
        "category": "senior_citizen",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Free assisted-living devices (hearing aids, wheelchairs, spectacles, walkers, dentures) for senior citizens aged 60+.",
            "hi": "60 वर्ष से अधिक आयु के वरिष्ठ नागरिकों को श्रवण यंत्र, व्हीलचेयर, चश्मा, वॉकर आदि सहायक उपकरण मुफ्त।",
            "or": "୬୦ ବର୍ଷରୁ ଅଧିକ ବୟସ୍କ ନାଗରିକଙ୍କୁ ମାଗଣା ଶ୍ରବଣ ଯନ୍ତ୍ର, ହ୍ୱିଲଚେୟାର, ଚଷମା ଓ ୱାକର ପ୍ରଦାନ |"
        },
        "documents_required": ["Aadhaar Card", "Age Proof (60+)", "BPL / Income Certificate (<= Rs. 15,000/month)", "Medical Assessment Certificate"],
        "deadline": None,
        "apply_url": "https://www.alimco.in/",
        "source_url": "https://socialjustice.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "age", "op": "gte", "value": 60},
                {"field": "annual_income", "op": "lte", "value": 180000}
            ]
        },
        "details": "Implemented through ALIMCO to supply physical aids and assisted-living devices to senior citizens suffering from age-related disabilities."
    },
    {
        "slug": "baristha-tirtha-odisha",
        "name": {
            "en": "Baristha Nagarika Tirtha Yatra Yojana (Odisha)",
            "hi": "वरिष्ठ नागरिक तीर्थ यात्रा योजना (ओडिशा)",
            "or": "ବରିଷ୍ଠ ନାଗରିକ ତୀର୍ଥଯାତ୍ରା ଯୋଜନା (ଓଡ଼ିଶା)"
        },
        "category": "senior_citizen",
        "level": "STATE",
        "state": "Odisha",
        "benefits": {
            "en": "Government-sponsored rail pilgrimage travel, food, accommodation, and medical escort for senior citizens of Odisha aged 60–75.",
            "hi": "ओडिशा के 60–75 वर्ष के वरिष्ठ नागरिकों के लिए सरकारी खर्च पर तीर्थ यात्रा, भोजन, आवास एवं चिकित्सा सुविधा।",
            "or": "ଓଡ଼ିଶାର ୬୦-୭୫ ବର୍ଷ ବୟସ୍କ ନାଗରିକଙ୍କ ପାଇଁ ସରକାରୀ ଖର୍ଚ୍ଚରେ ତୀର୍ଥଯାତ୍ରା, ଖାଦ୍ୟ, ରହଣି ଓ ସ୍ୱାସ୍ଥ୍ୟ ସେବା |"
        },
        "documents_required": ["Aadhaar Card", "Age Proof (60–75)", "Fitness Certificate from Govt Doctor", "Odisha Resident Proof"],
        "deadline": "2026-09-30",
        "apply_url": "https://tourism.odisha.gov.in/",
        "source_url": "https://tourism.odisha.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Odisha"},
                {"field": "age", "op": "between", "value": [60, 75]},
                {"field": "annual_income", "op": "lte", "value": 300000}
            ]
        },
        "details": "Jointly conducted by Odisha Tourism and IRCTC enabling economically modest senior citizens to visit major religious circuits across India."
    },
    {
        "slug": "scss-senior",
        "name": {
            "en": "Senior Citizens Savings Scheme (SCSS)",
            "hi": "वरिष्ठ नागरिक बचत योजना (एससीएसएस)",
            "or": "ବରିଷ୍ଠ ନାଗରିକ ସଞ୍ଚୟ ଯୋଜନା (SCSS)"
        },
        "category": "senior_citizen",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Sovereign-backed 5-year savings deposit up to Rs. 30 lakh offering 8.2% p.a. quarterly interest and Section 80C tax benefit.",
            "hi": "30 लाख रुपये तक की जमा पर 8.2% वार्षिक तिमाही ब्याज और धारा 80C कर लाभ वाली सरकारी बचत योजना।",
            "or": "୩୦ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ଜମା ଉପରେ ବାର୍ଷିକ ୮.୨% ତ୍ରୈମାସିକ ସୁଧ ଓ ଆୟକର ରିହାତି ସୁବିଧା |"
        },
        "documents_required": ["Aadhaar Card", "PAN Card", "Age Proof (60+)", "Passport-size Photographs"],
        "deadline": None,
        "apply_url": "https://www.indiapost.gov.in/",
        "source_url": "https://www.nsiindia.gov.in/",
        "active": True,
        "rule": {
            "field": "age",
            "op": "gte",
            "value": 60
        },
        "details": "Available at Post Offices and authorized public/private banks across India for resident senior citizens seeking safe quarterly retirement income."
    },

    # --- HEALTH (5) ---
    {
        "slug": "ayushman-bharat-pmjay",
        "name": {
            "en": "Ayushman Bharat - Pradhan Mantri Jan Arogya Yojana (AB-PMJAY)",
            "hi": "आयुष्मान भारत - प्रधानमंत्री जन आरोग्य योजना",
            "or": "ଆୟୁଷ୍ମାନ ଭାରତ - ପ୍ରଧାନମନ୍ତ୍ରୀ ଜନ ଆରୋଗ୍ୟ ଯୋଜନା (AB-PMJAY)"
        },
        "category": "health",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Rs. 5 lakh per family per year cashless secondary and tertiary hospitalization cover; universal Rs. 5 lakh top-up for all seniors aged 70+.",
            "hi": "प्रति परिवार प्रति वर्ष 5 लाख रुपये तक कैशलेस अस्पताल उपचार; 70+ आयु के सभी वरिष्ठ नागरिकों के लिए विशेष 5 लाख कवर।",
            "or": "ପ୍ରତି ପରିବାରକୁ ବାର୍ଷିକ ୫ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ କ୍ୟାଶଲେସ୍ ଚିକିତ୍ସା ସୁବିଧା; ୭୦+ ବୟସ୍କଙ୍କ ପାଇଁ ସାର୍ବଜନୀନ ୫ ଲକ୍ଷ ଟଙ୍କା କଭର |"
        },
        "documents_required": ["Aadhaar Card", "Ration Card / SECC Eligibility / PM Letter", "Family ID"],
        "deadline": None,
        "apply_url": "https://beneficiary.nha.gov.in/",
        "source_url": "https://pmjay.gov.in/",
        "active": True,
        "rule": {
            "any": [
                {"field": "annual_income", "op": "lte", "value": 250000},
                {"field": "age", "op": "gte", "value": 70}
            ]
        },
        "details": "World's largest publicly funded health assurance scheme providing portable cashless treatment across over 29,000 empanelled public and private hospitals."
    },
    {
        "slug": "gbsky-odisha",
        "name": {
            "en": "Gopabandhu Jan Arogya Yojana (Odisha)",
            "hi": "गोपबंधु जन आरोग्य योजना (ओडिशा)",
            "or": "ଗୋପବନ୍ଧୁ ଜନ ଆରୋଗ୍ୟ ଯୋଜନା (ଓଡ଼ିଶା)"
        },
        "category": "health",
        "level": "STATE",
        "state": "Odisha",
        "benefits": {
            "en": "Cashless healthcare cover of Rs. 5 lakh per family per annum (additional Rs. 5 lakh for women members, up to Rs. 10 lakh) across Odisha and outside.",
            "hi": "ओडिशा के पात्र परिवारों को 5 लाख रुपये (महिला सदस्यों के लिए अतिरिक्त 5 लाख) तक कैशलेस स्वास्थ्य बीमा।",
            "or": "ଓଡ଼ିଶାର ଯୋଗ୍ୟ ପରିବାରକୁ ବାର୍ଷିକ ୫ ଲକ୍ଷ ଟଙ୍କା (ମହିଳା ସଦସ୍ୟଙ୍କ ପାଇଁ ଅତିରିକ୍ତ ୫ ଲକ୍ଷ) କ୍ୟାଶଲେସ୍ ସ୍ୱାସ୍ଥ୍ୟ ସେବା |"
        },
        "documents_required": ["Aadhaar Card", "NFSA / SFSS Ration Card (Odisha)", "GJAY Health Card"],
        "deadline": None,
        "apply_url": "https://health.odisha.gov.in/",
        "source_url": "https://health.odisha.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Odisha"},
                {"field": "annual_income", "op": "lte", "value": 250000}
            ]
        },
        "details": "Converged with AB-PMJAY in Odisha to offer seamless cashless inpatient treatment for NFSA/SFSS ration card families across Odisha and empanelled referral hospitals nationwide."
    },
    {
        "slug": "janani-suraksha-yojana",
        "name": {
            "en": "Janani Suraksha Yojana (JSY)",
            "hi": "जननी सुरक्षा योजना (जेएसवाई)",
            "or": "ଜନନୀ ସୁରକ୍ଷା ଯୋଜନା (JSY)"
        },
        "category": "health",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Cash assistance of Rs. 1,400 (rural) / Rs. 1,000 (urban) in Low Performing States like Odisha for institutional delivery at government/accredited hospitals.",
            "hi": "सरकारी या मान्यता प्राप्त अस्पताल में प्रसव पर ग्रामीण क्षेत्रों में 1,400 रुपये और शहरी क्षेत्रों में 1,000 रुपये नकद सहायता।",
            "or": "ସରକାରୀ ହସ୍ପିଟାଲରେ ପ୍ରସବ ପାଇଁ ଗ୍ରାମାଞ୍ଚଳରେ ୧,୪୦୦ ଟଙ୍କା ଓ ସହରାଞ୍ଚଳରେ ୧,୦୦୦ ଟଙ୍କା ଆର୍ଥିକ ସହାୟତା |"
        },
        "documents_required": ["Aadhaar Card", "JSY / Antenatal Registration Card", "Bank Passbook", "Delivery Discharge Slip"],
        "deadline": None,
        "apply_url": "https://nhm.gov.in/",
        "source_url": "https://nhm.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "between", "value": [18, 45]},
                {"field": "annual_income", "op": "lte", "value": 200000}
            ]
        },
        "details": "Safe motherhood intervention under the National Health Mission (NHM) reducing maternal and neonatal mortality by promoting institutional delivery."
    },
    {
        "slug": "adip-disability-health",
        "name": {
            "en": "ADIP Scheme (Assistive Devices for Persons with Disabilities)",
            "hi": "एडिप योजना (दिव्यांगजनों के लिए सहायक उपकरण)",
            "or": "ADIP ଯୋଜନା (ଦିବ୍ୟାଙ୍ଗ ବ୍ୟକ୍ତିଙ୍କ ପାଇଁ ସହାୟକ ଉପକରଣ)"
        },
        "category": "health",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Free or subsidized modern assistive devices (motorized tricycles, hearing aids, Braille kits, prosthetics) for certified Persons with Disabilities.",
            "hi": "प्रमाणित दिव्यांगजनों को मोटराइज्ड ट्राइसाइकिल, श्रवण यंत्र, ब्रेल किट एवं कृत्रिम अंग नि:शुल्क या रियायती दर पर।",
            "or": "ପ୍ରମାଣିତ ଦିବ୍ୟାଙ୍ଗ ବ୍ୟକ୍ତିଙ୍କୁ ମାଗଣା କିମ୍ବା ରିହାତି ମୂଲ୍ୟରେ ମୋଟରଯୁକ୍ତ ଟ୍ରାଇସାଇକେଲ, ଶ୍ରବଣ ଯନ୍ତ୍ର ଓ କୃତ୍ରିମ ଅଙ୍ଗ |"
        },
        "documents_required": ["UDID Card / Disability Certificate (>=40%)", "Aadhaar Card", "Income Certificate (<= Rs. 30,000/month)"],
        "deadline": None,
        "apply_url": "https://www.swavlambancard.gov.in/",
        "source_url": "https://disabilityaffairs.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "disability", "op": "eq", "value": True},
                {"field": "annual_income", "op": "lte", "value": 360000}
            ]
        },
        "details": "Provides durable, scientifically manufactured aids and appliances to promote physical, social, and economic rehabilitation of persons with >=40% benchmark disability."
    },
    {
        "slug": "niramaya-odisha",
        "name": {
            "en": "Niramaya & Nidan Free Diagnostics Scheme (Odisha)",
            "hi": "निरामय एवं निदान नि:शुल्क जांच योजना (ओडिशा)",
            "or": "ନିରାମୟ ଏବଂ ନିଦାନ ମାଗଣା ରୋଗ ନିରୂପଣ ଯୋଜନା (ଓଡ଼ିଶା)"
        },
        "category": "health",
        "level": "STATE",
        "state": "Odisha",
        "benefits": {
            "en": "Free essential medicines and free diagnostic/pathology/imaging tests at all Government health institutions in Odisha.",
            "hi": "ओडिशा के सभी सरकारी स्वास्थ्य केंद्रों पर आवश्यक दवाएं एवं पैथोलॉजी जांच पूरी तरह नि:शुल्क।",
            "or": "ଓଡ଼ିଶାର ସମସ୍ତ ସରକାରୀ ସ୍ୱାସ୍ଥ୍ୟକେନ୍ଦ୍ରରେ ମାଗଣା ଅତ୍ୟାବଶ୍ୟକ ଔଷଧ ଓ ରୋଗ ନିରୂପଣ ପରୀକ୍ଷା ସୁବିଧା |"
        },
        "documents_required": ["OPD / IPD Prescription Ticket at Govt Hospital", "Aadhaar Card (optional for registration)"],
        "deadline": None,
        "apply_url": "https://osmcl.nic.in/",
        "source_url": "https://health.odisha.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Odisha"},
                {"field": "annual_income", "op": "lte", "value": 500000}
            ]
        },
        "details": "Administered by Odisha State Medical Corporation (OSMCL) ensuring zero out-of-pocket spending on essential drugs and diagnostics in public facilities."
    },

    # --- HOUSING (4) ---
    {
        "slug": "pmay-gramin",
        "name": {
            "en": "Pradhan Mantri Awaas Yojana - Gramin (PMAY-G)",
            "hi": "प्रधानमंत्री आवास योजना - ग्रामीण (पीएमएवाई-जी)",
            "or": "ପ୍ରଧାନମନ୍ତ୍ରୀ ଆବାସ ଯୋଜନା - ଗ୍ରାମୀଣ (PMAY-G)"
        },
        "category": "housing",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Rs. 1.20 lakh (plain areas) / Rs. 1.30 lakh (hilly/IAP districts) financial assistance plus 90–95 days MGNREGS wage support for building a pucca rural house.",
            "hi": "ग्रामीण पक्का घर बनाने के लिए 1.20 लाख से 1.30 लाख रुपये सहायता एवं मनरेगा मजदूरी सहयोग।",
            "or": "ଗ୍ରାମାଞ୍ଚଳରେ ପକ୍କା ଘର ନିର୍ମାଣ ପାଇଁ ୧.୨୦ ଲକ୍ଷ ରୁ ୧.୩୦ ଲକ୍ଷ ଟଙ୍କା ସହାୟତା ଓ ମନରେଗା ମଜୁରୀ |"
        },
        "documents_required": ["Aadhaar Card", "Job Card (MGNREGS)", "Bank Passbook", "Awaas+ / SECC Verification", "Land Patta"],
        "deadline": None,
        "apply_url": "https://pmayg.nic.in/",
        "source_url": "https://pmayg.nic.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "residence_type", "op": "eq", "value": "rural"},
                {"field": "owns_pucca_house", "op": "eq", "value": False},
                {"field": "annual_income", "op": "lte", "value": 180000},
                {"field": "land_acres", "op": "lte", "value": 2.5}
            ]
        },
        "details": "Aims to provide a pucca house with basic amenities (LPG, electricity, toilet) to houseless families and households living in kutcha/dilapidated rural houses."
    },
    {
        "slug": "pmay-urban",
        "name": {
            "en": "Pradhan Mantri Awaas Yojana - Urban (PMAY-U 2.0)",
            "hi": "प्रधानमंत्री आवास योजना - शहरी (पीएमएवाई-यू 2.0)",
            "or": "ପ୍ରଧାନମନ୍ତ୍ରୀ ଆବାସ ଯୋଜନା - ସହରାଞ୍ଚଳ (PMAY-U 2.0)"
        },
        "category": "housing",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Up to Rs. 2.50 lakh central assistance under Beneficiary-Led Construction (BLC) or Interest Subsidy Scheme (ISS) up to Rs. 1.80 lakh for EWS/LIG urban households.",
            "hi": "शहरी ईडब्ल्यूएस/एलआईजी परिवारों को घर निर्माण पर 2.50 लाख रुपये तक सहायता या होम लोन ब्याज सब्सिडी।",
            "or": "ସହରାଞ୍ଚଳ EWS/LIG ପରିବାରଙ୍କୁ ପକ୍କା ଘର ନିର୍ମାଣ ପାଇଁ ୨.୫୦ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ସହାୟତା କିମ୍ବା ସୁଧ ସବସିଡି |"
        },
        "documents_required": ["Aadhaar Card", "Income Certificate (EWS <=3L / LIG <=6L)", "Urban Property / Lease Document", "Bank Account"],
        "deadline": None,
        "apply_url": "https://pmay-urban.gov.in/",
        "source_url": "https://pmaymis.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "residence_type", "op": "eq", "value": "urban"},
                {"field": "owns_pucca_house", "op": "eq", "value": False},
                {"field": "annual_income", "op": "lte", "value": 600000},
                {"field": "occupation", "op": "ne", "value": "farmer"}
            ]
        },
        "details": "Ministry of Housing and Urban Affairs programme supporting urban EWS, LIG, and MIG families who do not own a pucca house anywhere in India."
    },
    {
        "slug": "antyodaya-gruha-odisha",
        "name": {
            "en": "Antyodaya Gruha Yojana (Odisha)",
            "hi": "अंत्योदय गृह योजना (ओडिशा)",
            "or": "ଅନ୍ତ୍ୟୋଦୟ ଗୃହ ଯୋଜନା (ଓଡ଼ିଶା)"
        },
        "category": "housing",
        "level": "STATE",
        "state": "Odisha",
        "benefits": {
            "en": "Rs. 1.20 lakh state grant plus completion incentives (Rs. 20,000 for 4-month completion) for eligible rural vulnerable households in Odisha.",
            "hi": "ओडिशा के वंचित ग्रामीण परिवारों को पक्का आवास निर्माण हेतु 1.20 लाख रुपये व समय पर पूर्णता प्रोत्साहन।",
            "or": "ଓଡ଼ିଶାର ଯୋଗ୍ୟ ଗ୍ରାମୀଣ ପରିବାରଙ୍କୁ ପକ୍କା ଘର ନିର୍ମାଣ ପାଇଁ ୧.୨୦ ଲକ୍ଷ ଟଙ୍କା ଓ ଶୀଘ୍ର ନିର୍ମାଣ ପ୍ରୋତ୍ସାହନ |"
        },
        "documents_required": ["Aadhaar Card", "Ration Card / BPL Proof", "Odisha Rural Residence Proof", "Bank Passbook"],
        "deadline": None,
        "apply_url": "https://panchayat.odisha.gov.in/",
        "source_url": "https://panchayat.odisha.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Odisha"},
                {"field": "annual_income", "op": "lte", "value": 180000}
            ]
        },
        "details": "Odisha state rural housing scheme covering eligible families left out of PMAY-G, disaster-affected households, PwDs, and forest-right patta holders."
    },
    {
        "slug": "basundhara-odisha",
        "name": {
            "en": "Vasundhara Homestead Land Scheme (Odisha)",
            "hi": "वसुंधरा आवासीय भूमि योजना (ओडिशा)",
            "or": "ବସୁନ୍ଧରା ବାସସ୍ଥାନ ଜମି ଯୋଜନା (ଓଡ଼ିଶା)"
        },
        "category": "housing",
        "level": "STATE",
        "state": "Odisha",
        "benefits": {
            "en": "Free allotment of up to 4–10 decimals of homestead land patta (Record of Rights) to homesteadless rural families in Odisha.",
            "hi": "ओडिशा के भूमिहीन ग्रामीण परिवारों को आवास हेतु मुफ्त आवासीय भूमि पट्टा (4 से 10 डिसमिल)।",
            "or": "ଓଡ଼ିଶାର ବାସସ୍ଥାନହୀନ ଗ୍ରାମୀଣ ପରିବାରଙ୍କୁ ମାଗଣା ୪ ରୁ ୧୦ ଡିସିମିଲ୍ ବାସୋପଯୋଗୀ ଜମି ପଟ୍ଟା |"
        },
        "documents_required": ["Aadhaar Card", "Income Certificate", "Tehsildar Verification Report", "Odisha Domicile Certificate"],
        "deadline": None,
        "apply_url": "https://revenue.odisha.gov.in/",
        "source_url": "https://revenue.odisha.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Odisha"},
                {"field": "annual_income", "op": "lte", "value": 150000},
                {"field": "land_acres", "op": "lte", "value": 0.1}
            ]
        },
        "details": "Revenue & Disaster Management Department, Odisha initiative providing secure homestead land titles to rural homesteadless families so they can access housing grants."
    },

    # --- SMALL BUSINESS & LIVELIHOOD (5) ---
    {
        "slug": "pm-mudra",
        "name": {
            "en": "Pradhan Mantri Mudra Yojana (PMMY)",
            "hi": "प्रधानमंत्री मुद्रा योजना (पीएमएमवाई)",
            "or": "ପ୍ରଧାନମନ୍ତ୍ରୀ ମୁଦ୍ରା ଯୋଜନା (PMMY)"
        },
        "category": "business",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Collateral-free micro and small business loans up to Rs. 20 lakh across Shishu (up to Rs. 50k), Kishore, Tarun, and Tarun Plus tiers.",
            "hi": "शिशु, किशोर, तरुण श्रेणियों में छोटे व्यवसायों के लिए 20 लाख रुपये तक बिना गारंटी ऋण।",
            "or": "ଶିଶୁ, କିଶୋର ଓ ତରୁଣ ଶ୍ରେଣୀରେ କ୍ଷୁଦ୍ର ବ୍ୟବସାୟ ପାଇଁ ୨୦ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ବିନା ବନ୍ଧକ ଋଣ |"
        },
        "documents_required": ["Aadhaar Card", "PAN Card", "Business Address & Activity Proof", "Bank Statement / Quotation"],
        "deadline": None,
        "apply_url": "https://www.udyamimitra.in/",
        "source_url": "https://www.mudra.org.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "age", "op": "gte", "value": 18},
                {"field": "occupation", "op": "in", "value": ["self_employed", "artisan", "farmer", "unemployed"]}
            ]
        },
        "details": "Provides institutional credit through banks, NBFCs, and MFIs for non-corporate, non-farm small/micro income-generating enterprises and allied agriculture."
    },
    {
        "slug": "pm-vishwakarma",
        "name": {
            "en": "PM Vishwakarma Yojana",
            "hi": "पीएम विश्वकर्मा योजना",
            "or": "ପିଏମ୍ ବିଶ୍ୱକର୍ମା ଯୋଜନା"
        },
        "category": "business",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "PM Vishwakarma Certificate & ID, Rs. 500/day skill training stipend, Rs. 15,000 toolkit e-voucher, and collateral-free loan up to Rs. 3 lakh at 5% interest.",
            "hi": "कारीगरों को 500 रुपये प्रतिदिन प्रशिक्षण भत्ता, 15,000 रुपये टूलकिट अनुदान और 5% ब्याज पर 3 लाख रुपये तक ऋण।",
            "or": "କାରିଗରମାନଙ୍କୁ ଦୈନିକ ୫୦୦ ଟଙ୍କା ତାଲିମ ଭତ୍ତା, ୧୫,୦୦୦ ଟଙ୍କା ଟୁଲକିଟ୍ ଓ ୫% ସୁଧରେ ୩ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ଋଣ |"
        },
        "documents_required": ["Aadhaar Card", "Mobile Linked to Aadhaar", "Bank Passbook", "Ration Card", "Artisan Trade Self-Declaration"],
        "deadline": None,
        "apply_url": "https://pmvishwakarma.gov.in/",
        "source_url": "https://pmvishwakarma.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "age", "op": "gte", "value": 18},
                {"field": "occupation", "op": "eq", "value": "artisan"}
            ]
        },
        "details": "Covers 18 traditional artisan trades (carpenter, blacksmith, goldsmith, potter, cobbler, mason, tailor, weaver, fisher-net maker, etc.) via CSC registration."
    },
    {
        "slug": "pm-svanidhi",
        "name": {
            "en": "PM SVANidhi (Street Vendor AtmaNirbhar Nidhi)",
            "hi": "पीएम स्वनिधि (स्ट्रीट वेंडर आत्मनिर्भर निधि)",
            "or": "ପିଏମ୍ ସ୍ୱନିଧି (ରାସ୍ତାକଡ଼ ବିକ୍ରେତା ଋଣ ଯୋଜନା)"
        },
        "category": "business",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Collateral-free working capital loans of Rs. 10,000, Rs. 20,000, and Rs. 50,000 with 7% interest subsidy and up to Rs. 1,200/year digital cashback.",
            "hi": "रेहड़ी-पटरी विक्रेताओं को 10,000 से 50,000 रुपये तक कार्यशील पूंजी ऋण एवं 7% ब्याज सब्सिडी।",
            "or": "ରାସ୍ତାକଡ଼ ବିକ୍ରେତାଙ୍କୁ ୧୦,୦୦୦ ରୁ ୫୦,୦୦୦ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ କାର୍ଯ୍ୟକାରୀ ପୁଞ୍ଜି ଋଣ ଓ ୭% ସୁଧ ସବସିଡି |"
        },
        "documents_required": ["Aadhaar Card", "Certificate of Vending / ULB LoR", "Bank Account", "UPI QR / Mobile Number"],
        "deadline": None,
        "apply_url": "https://pmsvanidhi.mohua.gov.in/",
        "source_url": "https://pmsvanidhi.mohua.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "age", "op": "gte", "value": 18},
                {"field": "occupation", "op": "in", "value": ["self_employed", "artisan"]},
                {"field": "annual_income", "op": "lte", "value": 300000}
            ]
        },
        "details": "Ministry of Housing & Urban Affairs micro-credit scheme helping urban and peri-urban street vendors formalize, rebuild working capital, and adopt digital payments."
    },
    {
        "slug": "pmegp",
        "name": {
            "en": "Prime Minister's Employment Generation Programme (PMEGP)",
            "hi": "प्रधानमंत्री रोजगार सृजन कार्यक्रम (पीएमईजीपी)",
            "or": "ପ୍ରଧାନମନ୍ତ୍ରୀ ନିଯୁକ୍ତି ସୃଷ୍ଟି କାର୍ଯ୍ୟକ୍ରମ (PMEGP)"
        },
        "category": "business",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "15%–35% margin money subsidy on project cost up to Rs. 50 lakh (manufacturing) and Rs. 20 lakh (services) for new micro-enterprises.",
            "hi": "नए सूक्ष्म उद्यम स्थापित करने पर 15% से 35% तक मार्जिन मनी सब्सिडी (विनिर्माण 50 लाख, सेवा 20 लाख तक)।",
            "or": "ନୂତନ କ୍ଷୁଦ୍ର ଶିଳ୍ପ ଓ ସେବା ଉଦ୍ୟୋଗ ପାଇଁ ପ୍ରକଳ୍ପ ମୂଲ୍ୟର ୧୫% ରୁ ୩୫% ପର୍ଯ୍ୟନ୍ତ ମାର୍ଜିନ୍ ମନି ସବସିଡି |"
        },
        "documents_required": ["Aadhaar Card", "PAN Card", "Project Report", "Educational Qualification (>= Class 8)", "Special Category Certificate (if applicable)"],
        "deadline": None,
        "apply_url": "https://www.kviconline.gov.in/pmegpeportal/",
        "source_url": "https://msme.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "age", "op": "gte", "value": 18},
                {"field": "education_level", "op": "in", "value": ["secondary", "higher_secondary", "graduate", "postgraduate", "iti_diploma"]},
                {"field": "occupation", "op": "in", "value": ["unemployed", "self_employed", "artisan"]}
            ]
        },
        "details": "Credit-linked subsidy scheme administered by KVIC and DICs generating self-employment across rural and urban India."
    },
    {
        "slug": "swayam-odisha",
        "name": {
            "en": "SWAYAM Youth Entrepreneurship Scheme (Odisha)",
            "hi": "स्वयं युवा उद्यमिता योजना (ओडिशा)",
            "or": "ସ୍ୱୟଂ ଯୁବ ଉଦ୍ୟୋଗୀ ଯୋଜନା (ଓଡ଼ିଶା)"
        },
        "category": "business",
        "level": "STATE",
        "state": "Odisha",
        "benefits": {
            "en": "Interest-free bank loan up to Rs. 1,00,000 for 4 years (100% state interest subvention) to rural and urban youth in Odisha.",
            "hi": "ओडिशा के 18–35 वर्ष के युवाओं को स्वरोजगार के लिए 1 लाख रुपये तक पूर्णतः ब्याज-मुक्त ऋण।",
            "or": "ଓଡ଼ିଶାର ୧୮-୩୫ ବର୍ଷୀୟ ଯୁବକ ଯୁବତୀଙ୍କୁ ସ୍ୱରୋଜଗାର ପାଇଁ ୧ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ବିନା ସୁଧରେ ବ୍ୟାଙ୍କ ଋଣ |"
        },
        "documents_required": ["Aadhaar Card", "Odisha Resident Proof", "Ration Card / BSKY / Income <= Rs. 2L", "Bank Passbook", "Business Proposal"],
        "deadline": None,
        "apply_url": "https://swayam.odisha.gov.in/",
        "source_url": "https://odisha.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Odisha"},
                {"field": "age", "op": "between", "value": [18, 35]},
                {"field": "occupation", "op": "in", "value": ["unemployed", "self_employed"]},
                {"field": "annual_income", "op": "lte", "value": 200000}
            ]
        },
        "details": "Government of Odisha youth self-employment initiative offering collateral-free, interest-free credit up to Rs. 1 lakh with full state credit guarantee."
    }
]


def format_rule_text(rule: dict, indent: int = 0) -> list[str]:
    pad = "  " * indent
    if "all" in rule:
        lines = [f"{pad}ALL of the following must be satisfied:"]
        for child in rule["all"]:
            lines.extend(format_rule_text(child, indent + 1))
        return lines
    if "any" in rule:
        lines = [f"{pad}ANY of the following must be satisfied:"]
        for child in rule["any"]:
            lines.extend(format_rule_text(child, indent + 1))
        return lines
    if "not" in rule:
        lines = [f"{pad}NOT:"]
        lines.extend(format_rule_text(rule["not"], indent + 1))
        return lines
    return [f"{pad}- {rule['field']} {rule['op']} {rule.get('value')}"]


def _resolve_indic_font() -> str | None:
    candidates = [
        Path("C:/Windows/Fonts/Nirmala.ttc"),
        Path("/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
    ]
    for p in candidates:
        if p.exists():
            return str(p)
    return None


def build_scheme_pdf(scheme: dict, out_path: Path) -> None:
    doc = fitz.open()
    font_path = _resolve_indic_font()
    font_name = "indic" if font_path else "helv"

    # Page 1: Overview, Benefits & Official Details
    p1 = doc.new_page(width=595, height=842)
    if font_path:
        p1.insert_font(fontname=font_name, fontfile=font_path)
    text_p1 = (
        f"OFFICIAL SCHEME GUIDELINE SUMMARY\n"
        f"Scheme Name: {scheme['name']['en']}\n"
        f"Hindi Name: {scheme['name']['hi']}\n"
        f"Odia Name: {scheme['name']['or']}\n"
        f"Slug: {scheme['slug']}\n"
        f"Category: {scheme['category'].upper()} | Level: {scheme['level']} | State: {scheme['state'] or 'All India'}\n"
        f"Official Portal: {scheme['apply_url']}\n"
        f"Source URL: {scheme['source_url']}\n\n"
        f"1. Overview & Objectives\n"
        f"{scheme['details']}\n\n"
        f"2. Financial & Welfare Benefits\n"
        f"{scheme['benefits']['en']}\n"
        f"Hindi Benefit Summary: {scheme['benefits']['hi']}\n"
        f"Odia Benefit Summary: {scheme['benefits']['or']}\n"
        + "".join(f"{k.upper()} Name: {v}\n" for k, v in scheme["name"].items() if k not in ("en", "hi", "or", "ur", "ks", "sd"))
        + "".join(f"{k.upper()} Benefit Summary: {v}\n" for k, v in scheme["benefits"].items() if k not in ("en", "hi", "or", "ur", "ks", "sd"))
    )
    arabic_lines = (
        "".join(f"{k.upper()} Name: {v}\n" for k, v in scheme["name"].items() if k in ("ur", "ks", "sd"))
        + "".join(f"{k.upper()} Benefit Summary: {v}\n" for k, v in scheme["benefits"].items() if k in ("ur", "ks", "sd"))
    )
    p1.insert_textbox(fitz.Rect(45, 45, 550, 660 if arabic_lines else 790), text_p1, fontsize=10.5, fontname=font_name)
    if arabic_lines:
        tahoma = Path("C:/Windows/Fonts/tahoma.ttf")
        arabic_font = "arabic" if tahoma.exists() else font_name
        if tahoma.exists():
            p1.insert_font(fontname="arabic", fontfile=str(tahoma))
        p1.insert_textbox(fitz.Rect(45, 665, 550, 790), arabic_lines, fontsize=10.5, fontname=arabic_font)

    # Page 2: Eligibility Criteria & Required Documents
    p2 = doc.new_page(width=595, height=842)
    if font_path:
        p2.insert_font(fontname=font_name, fontfile=font_path)
    rule_lines = "\n".join(format_rule_text(scheme["rule"]))
    docs_lines = "\n".join(f"{idx}. {d}" for idx, d in enumerate(scheme["documents_required"], start=1))
    text_p2 = (
        f"3. Deterministic Eligibility Criteria ({scheme['name']['en']})\n"
        f"{rule_lines}\n\n"
        f"4. Required Documents Checklist\n"
        f"{docs_lines}\n\n"
        f"5. Application Deadlines & Verification\n"
        f"Deadline: {scheme['deadline'] or 'Open year-round / rolling applications'}\n"
        f"Apply Online: {scheme['apply_url']}\n"
        f"Citizens should verify original Aadhaar, bank account seeding, and residence/income certificates "
        f"at their nearest Jan Seva Kendra / Mo Seba Kendra or official portal before submission.\n"
    )
    p2.insert_textbox(fitz.Rect(45, 45, 550, 790), text_p2, fontsize=10.5, fontname=font_name)
    doc.subset_fonts()
    doc.save(out_path, garbage=3, deflate=True)
    doc.close()


def build_scanned_ocr_sample(out_path: Path) -> None:
    """Create a rasterized image-only PDF with zero text layer to verify Tesseract OCR fallback."""
    src = fitz.open()
    page = src.new_page(width=595, height=400)
    page.insert_textbox(
        fitz.Rect(40, 40, 555, 360),
        (
            "PM-KISAN SCANNED NOTICE SAMPLE\n"
            "Pradhan Mantri Kisan Samman Nidhi provides Rs 6000 per year\n"
            "in three installments of Rs 2000 to eligible landholding farmers.\n"
            "Required documents include Aadhaar Card and Land Record Patta."
        ),
        fontsize=14,
        fontname="helv",
    )
    pix = page.get_pixmap(dpi=200)
    src.close()

    img_pdf = fitz.open()
    out_page = img_pdf.new_page(width=pix.width, height=pix.height)
    out_page.insert_image(out_page.rect, stream=pix.tobytes("png"))
    img_pdf.save(out_path)
    img_pdf.close()


def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    RAW_PDFS_DIR.mkdir(parents=True, exist_ok=True)
    DOCS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Write schemes_seed.json (without internal 'details' field)
    all_schemes = SCHEMES + PAN_INDIA_SCHEMES
    seed_payload = [{k: v for k, v in s.items() if k != "details"} for s in all_schemes]
    (DATA_DIR / "schemes_seed.json").write_text(
        json.dumps(seed_payload, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    # 2. Write docs/data-sources.md
    lines = [
        "# Official Scheme Data Sources",
        "",
        f"SahayAI curates **{len(all_schemes)} real Central, State, and Union Territory welfare schemes** across all 28 Indian States and 8 Union Territories.",
        "",
        "| # | Slug | Scheme Name | Category | Level | State | Official Source URL |",
        "|---|---|---|---|---|---|---|",
    ]
    for i, s in enumerate(all_schemes, start=1):
        lines.append(
            f"| {i} | `{s['slug']}` | {s['name']['en']} | {s['category']} | {s['level']} | {s['state'] or 'All India'} | {s['source_url']} |"
        )
    (DOCS_DIR / "data-sources.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    # 3. Generate PDFs
    for s in all_schemes:
        build_scheme_pdf(s, RAW_PDFS_DIR / f"{s['slug']}.pdf")
    build_scanned_ocr_sample(RAW_PDFS_DIR / "pm-kisan-scanned-sample.pdf")

    # 4. Write data/eval_questions.json (includes 10 retrieval sanity questions + E2E profile/lang cases)
    eval_questions = [
        {
            "id": "q01",
            "query": "How much financial support does PM-KISAN provide to farmers per year?",
            "lang": "en",
            "expected_slug": "pm-kisan",
            "expected_page": 1,
            "profile": {"occupation": "farmer", "land_acres": 2, "annual_income": 120000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q02",
            "query": "What is the annual assistance under Subhadra Yojana in Odisha and which age group qualifies?",
            "lang": "en",
            "expected_slug": "subhadra-yojana-odisha",
            "expected_page": 1,
            "profile": {"state": "Odisha", "gender": "female", "age": 30, "annual_income": 150000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q03",
            "query": "What are the required documents for CM-KISAN Odisha scheme?",
            "lang": "en",
            "expected_slug": "cm-kisan-odisha",
            "expected_page": 2,
            "profile": {"state": "Odisha", "occupation": "farmer", "land_acres": 3, "annual_income": 150000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q04",
            "query": "What is the interest rate and loan limit under PM Vishwakarma Yojana for artisans?",
            "lang": "en",
            "expected_slug": "pm-vishwakarma",
            "expected_page": 1,
            "profile": {"age": 28, "occupation": "artisan"},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q05",
            "query": "Who qualifies for Ayushman Bharat PM-JAY Rs 5 lakh health insurance cover?",
            "lang": "en",
            "expected_slug": "ayushman-bharat-pmjay",
            "expected_page": 1,
            "profile": {"age": 72, "annual_income": 500000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q06",
            "query": "What is the monthly pension under Madhu Babu Pension Yojana for senior citizens in Odisha?",
            "lang": "en",
            "expected_slug": "madhu-babu-old-age-odisha",
            "expected_page": 1,
            "profile": {"state": "Odisha", "age": 65, "annual_income": 80000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q07",
            "query": "What benefits does Gopabandhu Jan Arogya Yojana provide to women members in Odisha?",
            "lang": "en",
            "expected_slug": "gbsky-odisha",
            "expected_page": 1,
            "profile": {"state": "Odisha", "annual_income": 180000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q08",
            "query": "What documents are needed for Post-Matric Scholarship for SC Students?",
            "lang": "en",
            "expected_slug": "nsp-post-matric-sc",
            "expected_page": 2,
            "profile": {"occupation": "student", "social_category": "SC", "annual_income": 180000, "education_level": "graduate"},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q09",
            "query": "What is the loan limit and interest rate under SWAYAM Youth Entrepreneurship Scheme Odisha?",
            "lang": "en",
            "expected_slug": "swayam-odisha",
            "expected_page": 1,
            "profile": {"state": "Odisha", "age": 25, "occupation": "unemployed", "annual_income": 100000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q10",
            "query": "What financial grant does Antyodaya Gruha Yojana provide for rural housing in Odisha?",
            "lang": "en",
            "expected_slug": "antyodaya-gruha-odisha",
            "expected_page": 1,
            "profile": {"state": "Odisha", "annual_income": 120000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q11",
            "query": "मैं 2 एकड़ जमीन वाला किसान हूँ, मुझे कौन सी सरकारी योजना मिल सकती है?",
            "lang": "hi",
            "expected_slug": "pm-kisan",
            "expected_page": 1,
            "profile": {"occupation": "farmer", "land_acres": 2, "annual_income": 120000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q12",
            "query": "ମୁଁ ଓଡ଼ିଶାର ଜଣେ ମହିଳା, ମୋ ବୟସ ୩୦ ବର୍ଷ, ସୁଭଦ୍ରା ଯୋଜନାରେ କେତେ ଟଙ୍କା ମିଳିବ?",
            "lang": "or",
            "expected_slug": "subhadra-yojana-odisha",
            "expected_page": 1,
            "profile": {"state": "Odisha", "gender": "female", "age": 30, "annual_income": 150000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q13",
            "query": "What crop insurance premium do farmers pay under PMFBY?",
            "lang": "en",
            "expected_slug": "pmfby",
            "expected_page": 1,
            "profile": {"occupation": "farmer", "land_acres": 3},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q14",
            "query": "Can an urban salaried citizen with Rs 4 lakh income apply for PMAY Urban?",
            "lang": "en",
            "expected_slug": "pmay-urban",
            "expected_page": 1,
            "profile": {"annual_income": 400000, "occupation": "salaried", "residence_type": "urban", "owns_pucca_house": False},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q15",
            "query": "What assistive devices are covered under the ADIP scheme for persons with disabilities?",
            "lang": "en",
            "expected_slug": "adip-disability-health",
            "expected_page": 1,
            "profile": {"disability": True, "annual_income": 200000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q16",
            "query": "What monthly assistance does Majhi Ladki Bahin Yojana provide to women in Maharashtra?",
            "lang": "en",
            "expected_slug": "ladki-bahin-maharashtra",
            "expected_page": 1,
            "profile": {"state": "Maharashtra", "gender": "female", "age": 32, "annual_income": 180000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q17",
            "query": "தமிழ்நாட்டில் கலைஞர் மகளிர் உரிமைத் தொகை திட்டத்தில் மாதம் எவ்வளவு கிடைக்கும்?",
            "lang": "ta",
            "expected_slug": "kalaignar-magalir-urimai-tn",
            "expected_page": 1,
            "profile": {"state": "Tamil Nadu", "gender": "female", "age": 35, "annual_income": 150000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q18",
            "query": "తెలంగాణలో రైతు భరోసా పథకం కింద ఎకరాకు ఎంత సాయం లభిస్తుంది?",
            "lang": "te",
            "expected_slug": "rythu-bharosa-telangana",
            "expected_page": 1,
            "profile": {"state": "Telangana", "occupation": "farmer", "land_acres": 2},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q19",
            "query": "পশ্চিমবঙ্গের লক্ষ্মীর ভাণ্ডার প্রকল্পে মহিলারা মাসে কত টাকা ভাতা পান?",
            "lang": "bn",
            "expected_slug": "lakshmir-bhandar-wb",
            "expected_page": 1,
            "profile": {"state": "West Bengal", "gender": "female", "age": 38},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q20",
            "query": "महाराष्ट्रातील शेतकऱ्यांसाठी नमो शेतकरी महासन्मान निधी योजनेचे फायदे काय आहेत?",
            "lang": "mr",
            "expected_slug": "mjp-shetkari-maharashtra",
            "expected_page": 1,
            "profile": {"state": "Maharashtra", "occupation": "farmer", "land_acres": 2},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q21",
            "query": "ગુજરાતમાં નમો લક્ષ્મી યોજના હેઠળ વિદ્યાર્થિનીઓને કેટલી સહાય મળે છે?",
            "lang": "gu",
            "expected_slug": "namo-lakshmi-gujarat",
            "expected_page": 1,
            "profile": {"state": "Gujarat", "occupation": "student", "gender": "female", "annual_income": 250000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q22",
            "query": "ಕರ್ನಾಟಕದ ಗೃಹ ಲಕ್ಷ್ಮಿ ಯೋಜನೆಯಡಿ ಮಹಿಳೆಯರಿಗೆ ತಿಂಗಳಿಗೆ ಎಷ್ಟು ನೆರವು ಸಿಗುತ್ತದೆ?",
            "lang": "kn",
            "expected_slug": "gruha-lakshmi-karnataka",
            "expected_page": 1,
            "profile": {"state": "Karnataka", "gender": "female", "annual_income": 200000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q23",
            "query": "കേരളത്തിലെ കാരുണ്യ ആരോഗ്യ സുരക്ഷാ പദ്ധതിയിൽ എത്ര ലക്ഷം രൂപയുടെ ചികിത്സ ലഭിക്കും?",
            "lang": "ml",
            "expected_slug": "karunya-arogya-kerala",
            "expected_page": 1,
            "profile": {"state": "Kerala", "annual_income": 200000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q24",
            "query": "ਪੰਜਾਬ ਦੀ ਆਸ਼ੀਰਵਾਦ ਸ਼ਗੁਨ ਸਕੀਮ ਤਹਿਤ ਕਿੰਨੀ ਸਹਾਇਤਾ ਮਿਲਦੀ ਹੈ?",
            "lang": "pa",
            "expected_slug": "ashirwad-shagun-punjab",
            "expected_page": 1,
            "profile": {"state": "Punjab", "gender": "female", "age": 22, "annual_income": 90000},
            "expected_status": "ELIGIBLE"
        },
        {
            "id": "q25",
            "query": "What rooftop solar subsidy does PM Surya Ghar Muft Bijli Yojana offer across India?",
            "lang": "en",
            "expected_slug": "pm-surya-ghar",
            "expected_page": 1,
            "profile": {"age": 34, "annual_income": 600000},
            "expected_status": "ELIGIBLE"
        }
    ]
    (DATA_DIR / "eval_questions.json").write_text(
        json.dumps(eval_questions, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(f"Generated {len(all_schemes)} schemes, {len(all_schemes) + 1} PDFs, and {len(eval_questions)} eval questions.")


if __name__ == "__main__":
    main()
