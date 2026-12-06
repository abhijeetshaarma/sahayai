"""Curated Pan-India schemes (all 28 States + 8 Union Territories + additional Central schemes)."""

PAN_INDIA_SCHEMES: list[dict] = [
    # --- ADDITIONAL CENTRAL SCHEMES (4) ---
    {
        "slug": "pm-surya-ghar",
        "name": {
            "en": "PM Surya Ghar: Muft Bijli Yojana",
            "hi": "पीएम सूर्य घर: मुफ्त बिजली योजना",
            "or": "ପିଏମ୍ ସୂର୍ଯ୍ୟ ଘର: ମାଗଣା ବିଜୁଳି ଯୋଜନା",
        },
        "category": "housing",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Up to Rs. 78,000 subsidy for residential rooftop solar installation (up to 3 kW) plus up to 300 units free electricity monthly.",
            "hi": "घरेलू रूफटॉप सोलर पर 78,000 रुपये तक सब्सिडी और हर माह 300 यूनिट तक मुफ्त बिजली।",
            "or": "ଘରୋଇ ଛାତ ଉପରେ ସୋଲାର ପାଇଁ ୭୮,୦୦୦ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ସବସିଡି ଓ ମାସିକ ୩୦୦ ୟୁନିଟ୍ ମାଗଣା ବିଜୁଳି |",
        },
        "documents_required": ["Aadhaar Card", "Electricity Bill", "Proof of Residence / Roof Ownership", "Bank Account Passbook"],
        "deadline": "2027-03-31",
        "apply_url": "https://pmsuryaghar.gov.in/",
        "source_url": "https://pmsuryaghar.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "age", "op": "gte", "value": 18},
                {"field": "annual_income", "op": "lte", "value": 1200000},
            ]
        },
        "details": "PM Surya Ghar: Muft Bijli Yojana provides central financial assistance up to Rs. 78,000 directly to residential households across India installing rooftop solar systems.",
    },
    {
        "slug": "atal-pension-yojana",
        "name": {
            "en": "Atal Pension Yojana (APY)",
            "hi": "अटल पेंशन योजना (APY)",
            "or": "ଅଟଳ ପେନସନ ଯୋଜନା (APY)",
        },
        "category": "senior_citizen",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Guaranteed minimum monthly pension of Rs. 1,000 to Rs. 5,000 after age 60 for citizens aged 18–40 with spouse pension continuation.",
            "hi": "18 से 40 वर्ष के नागरिकों को 60 वर्ष के बाद 1,000 से 5,000 रुपये मासिक गारंटीड पेंशन।",
            "or": "୧୮ ରୁ ୪୦ ବର୍ଷର ନାଗରିକଙ୍କୁ ୬୦ ବର୍ଷ ପରେ ମାସିକ ୧,୦୦୦ ରୁ ୫,୦୦୦ ଟଙ୍କା ନିଶ୍ଚିତ ପେନସନ |",
        },
        "documents_required": ["Aadhaar Card", "Savings Bank Account", "Mobile Number"],
        "deadline": None,
        "apply_url": "https://www.npscra.nsdl.co.in/scheme-details.php",
        "source_url": "https://www.pfrda.org.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "age", "op": "between", "value": [18, 40]},
                {"field": "annual_income", "op": "lte", "value": 500000},
            ]
        },
        "details": "Atal Pension Yojana is a Government of India pension scheme focused on unorganized sector workers aged 18 to 40, providing fixed lifelong pension from age 60.",
    },
    {
        "slug": "pm-shram-yogi-maandhan",
        "name": {
            "en": "Pradhan Mantri Shram Yogi Maandhan (PM-SYM)",
            "hi": "प्रधानमंत्री श्रम योगी मानधन योजना (PM-SYM)",
            "or": "ପ୍ରଧାନମନ୍ତ୍ରୀ ଶ୍ରମ ଯୋଗୀ ମାନଧନ ଯୋଜନା (PM-SYM)",
        },
        "category": "business",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Assured Rs. 3,000 monthly old-age pension after age 60 for unorganized sector workers, labourers, artisans, and self-employed workers.",
            "hi": "असंगठित क्षेत्र के श्रमिकों, कारीगरों और स्वरोजगार कामगारों को 60 वर्ष बाद 3,000 रुपये मासिक पेंशन।",
            "or": "ଅସଂଗଠିତ କ୍ଷେତ୍ରର ଶ୍ରମିକ ଓ କାରିଗରଙ୍କୁ ୬୦ ବର୍ଷ ପରେ ମାସିକ ୩,୦୦୦ ଟଙ୍କା ପେନସନ |",
        },
        "documents_required": ["Aadhaar Card", "e-Shram Card", "Savings Bank / Jan Dhan Account"],
        "deadline": None,
        "apply_url": "https://maandhan.in/",
        "source_url": "https://labour.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "age", "op": "between", "value": [18, 40]},
                {"field": "occupation", "op": "in", "value": ["labourer", "artisan", "self_employed"]},
                {"field": "annual_income", "op": "lte", "value": 180000},
            ]
        },
        "details": "PM-SYM is a voluntary contributory pension scheme across India for unorganized workers earning up to Rs. 15,000 per month with 50% matching contribution by the Central Government.",
    },
    {
        "slug": "nsp-obc-pre-post-matric",
        "name": {
            "en": "PM-YASASVI Post-Matric Scholarship for OBC / EBC / DNT Students",
            "hi": "पीएम-यशस्वी ओबीसी/ईबीसी पोस्ट-मैट्रिक छात्रवृत्ति योजना",
            "or": "ପିଏମ୍-ଯଶସ୍ୱୀ OBC / EBC ପୋଷ୍ଟ-ମ୍ୟାଟ୍ରିକ୍ ଛାତ୍ରବୃତ୍ତି",
        },
        "category": "student",
        "level": "CENTRAL",
        "state": None,
        "benefits": {
            "en": "Tuition fee reimbursement and academic allowance up to Rs. 20,000 per year for OBC and EBC students in post-matric and higher education.",
            "hi": "ओबीसी और ईबीसी छात्रों को उच्च शिक्षा हेतु ट्यूशन शुल्क और 20,000 रुपये वार्षिक भत्ता।",
            "or": "OBC ଓ EBC ଛାତ୍ରଛାତ୍ରୀଙ୍କୁ ଉଚ୍ଚଶିକ୍ଷା ପାଇଁ ଟ୍ୟୁସନ ଫି ଓ ବାର୍ଷିକ ୨୦,୦୦୦ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ଭତ୍ତା |",
        },
        "documents_required": ["Aadhaar Card", "OBC / EBC Certificate", "Income Certificate", "Bonafide Student Certificate"],
        "deadline": "2026-11-30",
        "apply_url": "https://scholarships.gov.in/",
        "source_url": "https://socialjustice.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "occupation", "op": "eq", "value": "student"},
                {"field": "social_category", "op": "in", "value": ["OBC", "EWS"]},
                {"field": "annual_income", "op": "lte", "value": 250000},
            ]
        },
        "details": "PM-YASASVI supports OBC, EBC, and DNT students nationwide enrolled in higher secondary, diploma, graduate, and postgraduate courses via National Scholarship Portal.",
    },

    # --- STATE & UNION TERRITORY SCHEMES COVERING ALL REMAINING 27 STATES + 8 UTs ---
    {
        "slug": "annadata-sukhibhava-ap",
        "name": {
            "en": "Annadata Sukhibhava (Andhra Pradesh)",
            "hi": "अन्नदाता सुखीभव योजना (आंध्र प्रदेश)",
            "or": "ଅନ୍ନଦାତା ସୁଖୀଭବ ଯୋଜନା (ଆନ୍ଧ୍ରପ୍ରଦେଶ)",
            "te": "అన్నదాత సుఖీభవ పథకం (ఆంధ్రప్రదేశ్)",
        },
        "category": "farmer",
        "level": "STATE",
        "state": "Andhra Pradesh",
        "benefits": {
            "en": "Annual investment support up to Rs. 20,000 per year (including PM-KISAN share) directly to Andhra Pradesh farmer families.",
            "hi": "आंध्र प्रदेश के किसान परिवारों को प्रति वर्ष 20,000 रुपये तक की सीधी कृषि सहायता।",
            "or": "ଆନ୍ଧ୍ରପ୍ରଦେଶର ଚାଷୀ ପରିବାରଙ୍କୁ ବାର୍ଷିକ ୨୦,୦୦୦ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ କୃଷି ସହାୟତା |",
            "te": "ఆంధ్రప్రదేశ్ రైతు కుటుంబాలకు ఏటా రూ. 20,000 వరకు పెట్టుబడి సాయం.",
        },
        "documents_required": ["Aadhaar Card", "Pattadar Passbook", "Bank Account Passbook"],
        "deadline": None,
        "apply_url": "https://annadathasukhibhava.ap.gov.in/",
        "source_url": "https://ap.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Andhra Pradesh"},
                {"field": "occupation", "op": "eq", "value": "farmer"},
                {"field": "annual_income", "op": "lte", "value": 300000},
            ]
        },
        "details": "Annadata Sukhibhava is Andhra Pradesh's flagship farmer investment support programme complementing PM-KISAN for cultivating landowners and tenant farmers.",
    },
    {
        "slug": "atma-nirbhar-krishi-arunachal",
        "name": {
            "en": "Atma Nirbhar Krishi Yojana (Arunachal Pradesh)",
            "hi": "आत्मनिर्भर कृषि योजना (अरुणाचल प्रदेश)",
            "or": "ଆତ୍ମନିର୍ଭର କୃଷି ଯୋଜନା (ଅରୁଣାଚଳ ପ୍ରଦେଶ)",
        },
        "category": "farmer",
        "level": "STATE",
        "state": "Arunachal Pradesh",
        "benefits": {
            "en": "45% back-ended government subsidy and 45% bank credit at concessional interest for Arunachal Pradesh farmers and SHGs.",
            "hi": "अरुणाचल प्रदेश के किसानों को कृषि निवेश हेतु 45% सरकारी सब्सिडी और रियायती ऋण।",
            "or": "ଅରୁଣାଚଳ ପ୍ରଦେଶର ଚାଷୀଙ୍କୁ ୪୫% ସବସିଡି ଓ ରିହାତି ଋଣ ସହାୟତା |",
        },
        "documents_required": ["Aadhaar Card", "Land Possession Certificate", "Bank Account Details"],
        "deadline": None,
        "apply_url": "https://agri.arunachal.gov.in/",
        "source_url": "https://arunachalpradesh.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Arunachal Pradesh"},
                {"field": "occupation", "op": "eq", "value": "farmer"},
            ]
        },
        "details": "Atma Nirbhar Krishi Yojana provides front-loaded credit-linked subsidy support to farmers and farmer groups across Arunachal Pradesh.",
    },
    {
        "slug": "orunodoi-assam",
        "name": {
            "en": "Orunodoi 3.0 Women Empowerment Scheme (Assam)",
            "hi": "अरुणोदय 3.0 योजना (असम)",
            "or": "ଅରୁଣୋଦୟ ୩.୦ ଯୋଜନା (ଆସାମ)",
            "as": "অৰুণোদয় ৩.০ আঁচনি (অসম)",
        },
        "category": "women",
        "level": "STATE",
        "state": "Assam",
        "benefits": {
            "en": "Monthly direct benefit transfer of Rs. 1,250 to women heads of low-income households in Assam for nutrition and healthcare.",
            "hi": "असम के कम आय वाले परिवारों की महिला मुखियाओं को प्रतिमाह 1,250 रुपये की सीधी सहायता।",
            "or": "ଆସାମର ନିମ୍ନ ଆୟ ପରିବାରର ମହିଳା ମୁଖ୍ୟଙ୍କୁ ମାସିକ ୧,୨୫୦ ଟଙ୍କା ସହାୟତା |",
            "as": "অসমৰ নিম্ন আয়ৰ পৰিয়ালৰ মহিলা মুৰব্বীলৈ প্ৰতিমাহে ১,২৫০ টকাৰ আৰ্থিক সাহায্য।",
        },
        "documents_required": ["Aadhaar Card", "Assam Ration Card", "Bank Passbook"],
        "deadline": None,
        "apply_url": "https://orunodoi.assam.gov.in/",
        "source_url": "https://assam.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Assam"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "annual_income", "op": "lte", "value": 200000},
            ]
        },
        "details": "Orunodoi 3.0 transfers Rs. 1,250 per month via DBT to eligible women beneficiaries across Assam.",
    },
    {
        "slug": "bihar-student-credit-card",
        "name": {
            "en": "Bihar Student Credit Card Yojana",
            "hi": "बिहार स्टूडेंट क्रेडिट कार्ड योजना",
            "or": "ବିହାର ଛାତ୍ର କ୍ରେଡିଟ୍ କାର୍ଡ ଯୋଜନା",
        },
        "category": "student",
        "level": "STATE",
        "state": "Bihar",
        "benefits": {
            "en": "Education loan up to Rs. 4,00,000 at minimal 4% interest (1% for female, PwD, and transgender students) for higher studies.",
            "hi": "उच्च शिक्षा के लिए 4 लाख रुपये तक का शिक्षा ऋण मात्र 4% ब्याज (छात्राओं व दिव्यांगों के लिए 1%) पर।",
            "or": "ଉଚ୍ଚଶିକ୍ଷା ପାଇଁ ୪ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ଶିକ୍ଷା ଋଣ (ଛାତ୍ରୀ ଓ ଦିବ୍ୟାଙ୍ଗଙ୍କ ପାଇଁ ୧% ସୁଧ) |",
        },
        "documents_required": ["Aadhaar Card", "Bihar Residence Certificate", "12th Marksheet", "Admission Offer Letter"],
        "deadline": None,
        "apply_url": "https://www.7nishchay-yuvaupmission.bihar.gov.in/",
        "source_url": "https://state.bihar.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Bihar"},
                {"field": "occupation", "op": "eq", "value": "student"},
                {"field": "age", "op": "between", "value": [16, 25]},
            ]
        },
        "details": "Bihar Student Credit Card Yojana enables 12th-pass students domiciled in Bihar to pursue technical, degree, and professional courses with state-backed credit up to Rs. 4 lakh.",
    },
    {
        "slug": "mahtari-vandana-cg",
        "name": {
            "en": "Mahtari Vandana Yojana (Chhattisgarh)",
            "hi": "महतारी वंदन योजना (छत्तीसगढ़)",
            "or": "ମହତାରୀ ବନ୍ଦନ ଯୋଜନା (ଛତିଶଗଡ଼)",
        },
        "category": "women",
        "level": "STATE",
        "state": "Chhattisgarh",
        "benefits": {
            "en": "Rs. 1,000 per month (Rs. 12,000 per year) DBT financial assistance for married/widowed/divorced women aged 21–60 in Chhattisgarh.",
            "hi": "छत्तीसगढ़ की विवाहित/विधवा/तलाकशुदा महिलाओं (21–60 वर्ष) को 1,000 रुपये प्रतिमाह सहायता।",
            "or": "ଛତିଶଗଡ଼ର ମହିଳାଙ୍କୁ (୨୧–୬୦ ବର୍ଷ) ମାସିକ ୧,୦୦୦ ଟଙ୍କା ଆର୍ଥିକ ସହାୟତା |",
        },
        "documents_required": ["Aadhaar Card", "Marriage / Widow Certificate", "Chhattisgarh Domicile Proof", "Bank Passbook"],
        "deadline": None,
        "apply_url": "https://mahtarivandan.cgstate.gov.in/",
        "source_url": "https://cgstate.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Chhattisgarh"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "between", "value": [21, 60]},
                {"field": "annual_income", "op": "lte", "value": 250000},
            ]
        },
        "details": "Mahtari Vandana Yojana provides monthly direct financial support to women in Chhattisgarh for health, nutrition, and economic self-reliance.",
    },
    {
        "slug": "griha-aadhar-goa",
        "name": {
            "en": "Griha Aadhar Scheme (Goa)",
            "hi": "गृह आधार योजना (गोवा)",
            "or": "ଗୃହ ଆଧାର ଯୋଜନା (ଗୋଆ)",
        },
        "category": "women",
        "level": "STATE",
        "state": "Goa",
        "benefits": {
            "en": "Monthly financial support of Rs. 1,500 to homemakers and women heads of families in Goa to support household expenses.",
            "hi": "गोवा की गृहिणियों और महिला मुखियाओं को प्रति माह 1,500 रुपये की सीधी आर्थिक सहायता।",
            "or": "ଗୋଆର ଗୃହିଣୀ ଓ ମହିଳା ମୁଖ୍ୟଙ୍କୁ ମାସିକ ୧,୫୦୦ ଟଙ୍କା ଆର୍ଥିକ ସହାୟତା |",
        },
        "documents_required": ["Aadhaar Card", "15-Year Goa Residence Certificate", "Income Certificate", "Bank Passbook"],
        "deadline": None,
        "apply_url": "https://goaonline.gov.in/",
        "source_url": "https://goa.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Goa"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "annual_income", "op": "lte", "value": 300000},
            ]
        },
        "details": "Griha Aadhar is implemented by Goa's Directorate of Women and Child Development to provide monthly inflation-relief stipends to homemakers.",
    },
    {
        "slug": "namo-lakshmi-gujarat",
        "name": {
            "en": "Namo Lakshmi Yojana (Gujarat)",
            "hi": "नमो लक्ष्मी योजना (गुजरात)",
            "or": "ନମୋ ଲକ୍ଷ୍ମୀ ଯୋଜନା (ଗୁଜରାଟ)",
            "gu": "નમો લક્ષ્મી યોજના (ગુજરાત)",
        },
        "category": "student",
        "level": "STATE",
        "state": "Gujarat",
        "benefits": {
            "en": "Financial assistance up to Rs. 50,000 across Classes 9 to 12 for girl students in Gujarat to encourage secondary education completion.",
            "hi": "गुजरात में कक्षा 9 से 12 तक की छात्राओं को कुल 50,000 रुपये तक की छात्रवृत्ति सहायता।",
            "or": "ଗୁଜରାଟରେ ନବମ ରୁ ଦ୍ୱାଦଶ ଶ୍ରେଣୀର ଛାତ୍ରୀଙ୍କୁ ୫୦,୦୦୦ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ଛାତ୍ରବୃତ୍ତି |",
            "gu": "ગુજરાતમાં ધોરણ 9 થી 12 ની વિદ્યાર્થિનીઓને કુલ રૂ. 50,000 સુધીની નાણાકીય સહાય.",
        },
        "documents_required": ["Aadhaar Card", "School Enrollment Certificate", "Family Income Certificate", "Bank Account"],
        "deadline": None,
        "apply_url": "https://gujarat.gov.in/",
        "source_url": "https://education.gujarat.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Gujarat"},
                {"field": "occupation", "op": "eq", "value": "student"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "annual_income", "op": "lte", "value": 600000},
            ]
        },
        "details": "Namo Lakshmi Yojana supports adolescent girl students in Gujarat enrolled in Classes 9–12 with progressive DBT disbursements totaling Rs. 50,000.",
    },
    {
        "slug": "lado-lakshmi-haryana",
        "name": {
            "en": "Deen Dayal Lado Lakshmi Yojana (Haryana)",
            "hi": "दीन दयाल लाडो लक्ष्मी योजना (हरियाणा)",
            "or": "ଦୀନ ଦୟାଲ ଲାଡୋ ଲକ୍ଷ୍ମୀ ଯୋଜନା (ହରିୟାଣା)",
        },
        "category": "women",
        "level": "STATE",
        "state": "Haryana",
        "benefits": {
            "en": "Monthly financial assistance of Rs. 2,100 directly into bank accounts of eligible women in Haryana.",
            "hi": "हरियाणा की पात्र महिलाओं को प्रतिमाह 2,100 रुपये की सीधी आर्थिक सहायता।",
            "or": "ହରିୟାଣାର ଯୋଗ୍ୟ ମହିଳାଙ୍କୁ ମାସିକ ୨,୧୦૦ ଟଙ୍କା ସିଧାସଳଖ ସହାୟତା |",
        },
        "documents_required": ["Parivar Pehchan Patra (PPP)", "Aadhaar Card", "Haryana Domicile Certificate", "Bank Account"],
        "deadline": None,
        "apply_url": "https://haryana.gov.in/",
        "source_url": "https://wcdhry.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Haryana"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "gte", "value": 18},
                {"field": "annual_income", "op": "lte", "value": 180000},
            ]
        },
        "details": "Lado Lakshmi Yojana provides Rs. 2,100 monthly DBT empowerment support to low-income adult women domiciled in Haryana.",
    },
    {
        "slug": "pyari-behna-himachal",
        "name": {
            "en": "Indira Gandhi Pyari Behna Sukh Samman Nidhi (Himachal Pradesh)",
            "hi": "इंदिरा गांधी प्यारी बहना सुख सम्मान निधि (हिमाचल प्रदेश)",
            "or": "ଇନ୍ଦିରା ଗାନ୍ଧୀ ପ୍ୟାରୀ ବେହନା ସୁଖ ସମ୍ମାନ ନିଧି (ହିମାଚଳ ପ୍ରଦେଶ)",
        },
        "category": "women",
        "level": "STATE",
        "state": "Himachal Pradesh",
        "benefits": {
            "en": "Rs. 1,500 per month honorarium to adult women aged 18–59 in Himachal Pradesh.",
            "hi": "हिमाचल प्रदेश की 18 से 59 वर्ष की महिलाओं को प्रतिमाह 1,500 रुपये सम्मान निधि।",
            "or": "ହିମାଚଳ ପ୍ରଦେଶର ୧୮ ରୁ ୫୯ ବର୍ଷର ମହିଳାଙ୍କୁ ମାସିକ ୧,୫୦୦ ଟଙ୍କା ସମ୍ମାନ ନିଧି |",
        },
        "documents_required": ["Aadhaar Card", "Himachal Bonafide Certificate", "Ration Card", "Bank Account"],
        "deadline": None,
        "apply_url": "https://himachal.nic.in/",
        "source_url": "https://esomsa.hp.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Himachal Pradesh"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "between", "value": [18, 59]},
            ]
        },
        "details": "Provides Rs. 1,500 monthly social security support to eligible women residents across Himachal Pradesh.",
    },
    {
        "slug": "maiya-samman-jharkhand",
        "name": {
            "en": "Mukhyamantri Maiya Samman Yojana (Jharkhand)",
            "hi": "मुख्यमंत्री मंईयां सम्मान योजना (झारखंड)",
            "or": "ମୁଖ୍ୟମନ୍ତ୍ରୀ ମଇୟା ସମ୍ମାନ ଯୋଜନା (ଝାଡ଼ଖଣ୍ଡ)",
        },
        "category": "women",
        "level": "STATE",
        "state": "Jharkhand",
        "benefits": {
            "en": "Monthly direct financial assistance of Rs. 2,500 for eligible women aged 18–50 in Jharkhand.",
            "hi": "झारखंड की 18 से 50 वर्ष की पात्र महिलाओं को प्रतिमाह 2,500 रुपये की आर्थिक सहायता।",
            "or": "ଝାଡ଼ଖଣ୍ଡର ୧୮ ରୁ ୫୦ ବର୍ଷର ଯୋଗ୍ୟ ମହିଳାଙ୍କୁ ମାସିକ ୨,୫୦୦ ଟଙ୍କା ସହାୟତା |",
        },
        "documents_required": ["Aadhaar Card", "Ration Card", "Voter ID / Residence Proof", "Bank Passbook"],
        "deadline": None,
        "apply_url": "https://mmmsy.jharkhand.gov.in/",
        "source_url": "https://jharkhand.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Jharkhand"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "between", "value": [18, 50]},
                {"field": "annual_income", "op": "lte", "value": 250000},
            ]
        },
        "details": "Mukhyamantri Maiya Samman Yojana delivers monthly DBT assistance to women in Jharkhand for household welfare, nutrition, and autonomy.",
    },
    {
        "slug": "gruha-lakshmi-karnataka",
        "name": {
            "en": "Gruha Lakshmi Scheme (Karnataka)",
            "hi": "गृह लक्ष्मी योजना (कर्नाटक)",
            "or": "ଗୃହ ଲକ୍ଷ୍ମୀ ଯୋଜନା (କର୍ଣ୍ଣାଟକ)",
            "kn": "ಗೃಹ ಲಕ್ಷ್ಮಿ ಯೋಜನೆ (ಕರ್ನಾಟಕ)",
        },
        "category": "women",
        "level": "STATE",
        "state": "Karnataka",
        "benefits": {
            "en": "Rs. 2,000 monthly DBT support to the woman head of family in Karnataka holding BPL, APL, or Antyodaya ration cards.",
            "hi": "कर्नाटक के राशन कार्ड धारक परिवारों की महिला मुखियाओं को प्रतिमाह 2,000 रुपये की सहायता।",
            "or": "କର୍ଣ୍ଣାଟକର ରାସନ କାର୍ଡଧାରୀ ପରିବାରର ମହିଳା ମୁଖ୍ୟଙ୍କୁ ମାସିକ ୨,୦୦୦ ଟଙ୍କା ସହାୟତା |",
            "kn": "ಕರ್ನಾಟಕದ ಕುಟುಂಬದ ಯಜಮಾನಿ ಮಹಿಳೆಯರಿಗೆ ಪ್ರತಿ ತಿಂಗಳು ರೂ. 2,000 ಆರ್ಥಿಕ ನೆರವು.",
        },
        "documents_required": ["Aadhaar Card", "Karnataka Ration Card", "Bank Passbook"],
        "deadline": None,
        "apply_url": "https://sevasindhugs.karnataka.gov.in/",
        "source_url": "https://karnataka.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Karnataka"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "annual_income", "op": "lte", "value": 300000},
            ]
        },
        "details": "Gruha Lakshmi is one of Karnataka's flagship Guarantee Schemes providing Rs. 2,000/month directly to women household heads.",
    },
    {
        "slug": "yuva-nidhi-karnataka",
        "name": {
            "en": "Yuva Nidhi Unemployment Assistance (Karnataka)",
            "hi": "युवा निधि योजना (कर्नाटक)",
            "or": "ଯୁବ ନିଧି ଯୋଜନା (କର୍ଣ୍ଣାଟକ)",
            "kn": "ಯುವ ನಿಧಿ ಯೋಜನೆ (ಕರ್ನಾಟಕ)",
        },
        "category": "student",
        "level": "STATE",
        "state": "Karnataka",
        "benefits": {
            "en": "Rs. 3,000/month for unemployed graduates and Rs. 1,500/month for diploma holders in Karnataka for up to 24 months.",
            "hi": "कर्नाटक के बेरोजगार स्नातकों को 3,000 रुपये और डिप्लोमा धारकों को 1,500 रुपये मासिक भत्ता।",
            "or": "କର୍ଣ୍ଣାଟକର ବେକାର ସ୍ନାତକଙ୍କୁ ୩,୦୦୦ ଟଙ୍କା ଓ ଡିପ୍ଲୋମାଧାରୀଙ୍କୁ ୧,୫୦୦ ଟଙ୍କା ମାସିକ ଭତ୍ତା |",
            "kn": "ಕರ್ನಾಟಕದ ನಿರುದ್ಯೋಗಿ ಪದವೀಧರರಿಗೆ ತಿಂಗಳಿಗೆ ರೂ. 3,000 ಮತ್ತು ಡಿಪ್ಲೊಮಾ ಪದವೀಧರರಿಗೆ ರೂ. 1,500 ಭತ್ಯೆ.",
        },
        "documents_required": ["Aadhaar Card", "Degree / Diploma Certificate", "Karnataka Domicile Proof", "Bank Account"],
        "deadline": None,
        "apply_url": "https://sevasindhugs.karnataka.gov.in/",
        "source_url": "https://kaushalkar.com/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Karnataka"},
                {"field": "occupation", "op": "eq", "value": "unemployed"},
                {"field": "education_level", "op": "in", "value": ["graduate", "postgraduate", "iti_diploma"]},
            ]
        },
        "details": "Yuva Nidhi supports recent unemployed graduates and diploma holders domiciled in Karnataka with monthly unemployment allowances plus skill training.",
    },
    {
        "slug": "karunya-arogya-kerala",
        "name": {
            "en": "Karunya Arogya Suraksha Padhathi (KASP - Kerala)",
            "hi": "करुण्या आरोग्य सुरक्षा पद्धति (केरल)",
            "or": "କରୁଣ୍ୟା ଆରୋଗ୍ୟ ସୁରକ୍ଷା ପଦ୍ଧତି (କେରଳ)",
            "ml": "കാരുണ്യ ആരോഗ്യ സുരക്ഷാ പദ്ധതി (കേരളം)",
        },
        "category": "health",
        "level": "STATE",
        "state": "Kerala",
        "benefits": {
            "en": "Cashless health coverage of Rs. 5,00,000 per family per year for secondary and tertiary hospitalizations across Kerala.",
            "hi": "केरल में पात्र परिवारों को प्रति वर्ष 5 लाख रुपये तक का कैशलेस स्वास्थ्य बीमा।",
            "or": "କେରଳର ଯୋଗ୍ୟ ପରିବାରଙ୍କୁ ବାର୍ଷିକ ୫ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ନଗଦରହିତ ସ୍ୱାସ୍ଥ୍ୟ ବୀମା |",
            "ml": "കേരളത്തിലെ അർഹരായ കുടുംബങ്ങൾക്ക് വർഷം 5 ലക്ഷം രൂപ വരെയുള്ള സൗജന്യ ചികിത്സാ പരിരക്ഷ.",
        },
        "documents_required": ["Aadhaar Card", "Kerala Ration Card", "PM-JAY / KASP Health Card"],
        "deadline": None,
        "apply_url": "https://sha.kerala.gov.in/",
        "source_url": "https://kerala.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Kerala"},
                {"field": "annual_income", "op": "lte", "value": 300000},
            ]
        },
        "details": "KASP converges Central PM-JAY and State health protection in Kerala to cover over 42 lakh low-income families up to Rs. 5 lakh per year.",
    },
    {
        "slug": "ladli-behna-mp",
        "name": {
            "en": "Mukhyamantri Ladli Behna Yojana (Madhya Pradesh)",
            "hi": "मुख्यमंत्री लाड़ली बहना योजना (मध्य प्रदेश)",
            "or": "ମୁଖ୍ୟମନ୍ତ୍ରୀ ଲାଡଲୀ ବେହନା ଯୋଜନା (ମଧ୍ୟପ୍ରଦେଶ)",
        },
        "category": "women",
        "level": "STATE",
        "state": "Madhya Pradesh",
        "benefits": {
            "en": "Monthly direct cash transfer of Rs. 1,250 to women aged 21–60 in Madhya Pradesh from families with income <= Rs. 2.5 lakh.",
            "hi": "मध्य प्रदेश की 21 से 60 वर्ष की महिलाओं को प्रतिमाह 1,250 रुपये की सीधी आर्थिक सहायता।",
            "or": "ମଧ୍ୟପ୍ରଦେଶର ୨୧ ରୁ ୬୦ ବର୍ଷର ମହିଳାଙ୍କୁ ମାସିକ ୧,୨୫୦ ଟଙ୍କା ସିଧାସଳଖ ସହାୟତା |",
        },
        "documents_required": ["Samagra ID", "Aadhaar Card (DBT-enabled)", "Bank Account"],
        "deadline": None,
        "apply_url": "https://cmladlibahna.mp.gov.in/",
        "source_url": "https://mp.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Madhya Pradesh"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "between", "value": [21, 60]},
                {"field": "annual_income", "op": "lte", "value": 250000},
            ]
        },
        "details": "Ladli Behna Yojana promotes economic independence and nutrition security among women across Madhya Pradesh.",
    },
    {
        "slug": "ladki-bahin-maharashtra",
        "name": {
            "en": "Mukhyamantri Majhi Ladki Bahin Yojana (Maharashtra)",
            "hi": "मुख्यमंत्री माझी लाड़की बहिन योजना (महाराष्ट्र)",
            "or": "ମୁଖ୍ୟମନ୍ତ୍ରୀ ମାଝି ଲାଡକୀ ବହିନ ଯୋଜନା (ମହାରାଷ୍ଟ୍ର)",
            "mr": "मुख्यमंत्री माझी लाडकी बहीण योजना (महाराष्ट्र)",
        },
        "category": "women",
        "level": "STATE",
        "state": "Maharashtra",
        "benefits": {
            "en": "Rs. 1,500 per month DBT financial support to eligible women aged 21–65 in Maharashtra with annual family income up to Rs. 2.5 lakh.",
            "hi": "महाराष्ट्र की 21 से 65 वर्ष की पात्र महिलाओं को प्रतिमाह 1,500 रुपये की सीधी आर्थिक सहायता।",
            "or": "ମହାରାଷ୍ଟ୍ରର ୨୧ ରୁ ୬୫ ବର୍ଷର ଯୋଗ୍ୟ ମହିଳାଙ୍କୁ ମାସିକ ୧,୫୦୦ ଟଙ୍କା ସହାୟତା |",
            "mr": "महाराष्ट्रातील 21 ते 65 वयोगटातील पात्र महिलांना दरमहा रु. 1,500 थेट आर्थिक मदत.",
        },
        "documents_required": ["Aadhaar Card", "Maharashtra Domicile / Ration Card", "Income Certificate", "Bank Passbook"],
        "deadline": None,
        "apply_url": "https://ladakibahin.maharashtra.gov.in/",
        "source_url": "https://maharashtra.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Maharashtra"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "between", "value": [21, 65]},
                {"field": "annual_income", "op": "lte", "value": 250000},
            ]
        },
        "details": "Majhi Ladki Bahin Yojana empowers married, widowed, divorced, destitute, and unmarried women across Maharashtra with Rs. 1,500 monthly DBT.",
    },
    {
        "slug": "mjp-shetkari-maharashtra",
        "name": {
            "en": "Namo Shetkari Mahasanman Nidhi Yojana (Maharashtra)",
            "hi": "नमो शेतकरी महासम्मान निधि योजना (महाराष्ट्र)",
            "or": "ନମୋ ଶେତକରୀ ମହାସମ୍ମାନ ନିଧି ଯୋଜନା (ମହାରାଷ୍ଟ୍ର)",
            "mr": "नमो शेतकरी महासन्मान निधी योजना (महाराष्ट्र)",
        },
        "category": "farmer",
        "level": "STATE",
        "state": "Maharashtra",
        "benefits": {
            "en": "Additional Rs. 6,000 per year state top-up over PM-KISAN (total Rs. 12,000/year) for Maharashtra farmers.",
            "hi": "महाराष्ट्र के किसानों को पीएम-किसान के अतिरिक्त राज्य की ओर से 6,000 रुपये वार्षिक सहायता।",
            "or": "ମହାରାଷ୍ଟ୍ରର ଚାଷୀଙ୍କୁ PM-KISAN ସହିତ ଅତିରିକ୍ତ ୬,୦୦୦ ଟଙ୍କା ବାର୍ଷିକ ସହାୟତା |",
            "mr": "महाराष्ट्रातील शेतकऱ्यांना पीएम-किसान व्यतिरिक्त राज्य सरकारकडून वर्षाला रु. 6,000 अतिरिक्त मदत.",
        },
        "documents_required": ["Aadhaar Card", "7/12 Extract (Satbara)", "PM-KISAN Registration"],
        "deadline": None,
        "apply_url": "https://krishi.maharashtra.gov.in/",
        "source_url": "https://maharashtra.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Maharashtra"},
                {"field": "occupation", "op": "eq", "value": "farmer"},
                {"field": "land_acres", "op": "gt", "value": 0},
            ]
        },
        "details": "Namo Shetkari Mahasanman Nidhi doubles annual income support for Maharashtra PM-KISAN beneficiary farmers to Rs. 12,000 per year.",
    },
    {
        "slug": "cmht-manipur",
        "name": {
            "en": "Chief Minister's Hakshelgi Tengbang (CMHT - Manipur)",
            "hi": "मुख्यमंत्री हक्शेलगी तेंगबांग स्वास्थ्य योजना (मणिपुर)",
            "or": "ମୁଖ୍ୟମନ୍ତ୍ରୀ ହକସେଲଗୀ ତେଙ୍ଗବାଙ୍ଗ ସ୍ୱାସ୍ଥ୍ୟ ଯୋଜନା (ମଣିପୁର)",
        },
        "category": "health",
        "level": "STATE",
        "state": "Manipur",
        "benefits": {
            "en": "Cashless secondary and tertiary medical treatment up to Rs. 5,00,000 per year for low-income families in Manipur.",
            "hi": "मणिपुर के पात्र परिवारों को प्रति वर्ष 5 लाख रुपये तक का कैशलेस उपचार।",
            "or": "ମଣିପୁରର ଯୋଗ୍ୟ ପରିବାରଙ୍କୁ ବାର୍ଷିକ ୫ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ନଗଦରହିତ ଚିକିତ୍ସା |",
        },
        "documents_required": ["Aadhaar Card", "Manipur Domicile / SECC Card", "Income Certificate"],
        "deadline": None,
        "apply_url": "https://cmhtmanipur.gov.in/",
        "source_url": "https://manipur.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Manipur"},
                {"field": "annual_income", "op": "lte", "value": 250000},
            ]
        },
        "details": "CMHT provides cashless hospitalization coverage across empanelled hospitals for poor, widowed, and disabled citizens of Manipur.",
    },
    {
        "slug": "focus-farmer-meghalaya",
        "name": {
            "en": "FOCUS / FOCUS+ Farmer Producer Grant (Meghalaya)",
            "hi": "फोकस+ किसान सहायता योजना (मेघालय)",
            "or": "ଫୋକସ୍+ କୃଷକ ସହାୟତା ଯୋଜନା (ମେଘାଳୟ)",
        },
        "category": "farmer",
        "level": "STATE",
        "state": "Meghalaya",
        "benefits": {
            "en": "Rs. 5,000 direct household cash transfer plus Rs. 5,000 per producer group member for Meghalaya farmers.",
            "hi": "मेघालय के किसानों व उत्पादक समूहों को 5,000 रुपये की सीधी कृषि सहायता।",
            "or": "ମେଘାଳୟର ଚାଷୀଙ୍କୁ ୫,୦୦୦ ଟଙ୍କା ସିଧାସଳଖ କୃଷି ସହାୟତା |",
        },
        "documents_required": ["Aadhaar / EPIC", "Producer Group Membership", "Bank Account"],
        "deadline": None,
        "apply_url": "https://megagriculture.gov.in/",
        "source_url": "https://meghalaya.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Meghalaya"},
                {"field": "occupation", "op": "eq", "value": "farmer"},
            ]
        },
        "details": "Meghalaya FOCUS+ strengthens smallholder farmers and rural collectives with direct cash grants and market linkage.",
    },
    {
        "slug": "bana-kaih-mizoram",
        "name": {
            "en": "Bana Kaih Handholding Scheme (Mizoram)",
            "hi": "बाना काइह आजीविका सहायता योजना (मिज़ोरम)",
            "or": "ବାନା କାଇହ ଜୀବିକା ଯୋଜନା (ମିଜୋରାମ)",
        },
        "category": "business",
        "level": "STATE",
        "state": "Mizoram",
        "benefits": {
            "en": "Interest-free / subsidized collateral-free livelihood loans up to Rs. 50 lakh with Minimum Support Price procurement for farmers and entrepreneurs in Mizoram.",
            "hi": "मिज़ोरम के किसानों और उद्यमियों को ब्याज-रियायती आजीविका ऋण एवं उपज समर्थन।",
            "or": "ମିଜୋରାମର ଚାଷୀ ଓ ଉଦ୍ୟୋଗୀଙ୍କୁ ରିହାତି ଜୀବିକା ଋଣ ଓ ସହାୟତା |",
        },
        "documents_required": ["Aadhaar Card", "Mizoram Residence Proof", "Project Proposal", "Bank Passbook"],
        "deadline": None,
        "apply_url": "https://mizoram.gov.in/",
        "source_url": "https://planning.mizoram.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Mizoram"},
                {"field": "occupation", "op": "in", "value": ["farmer", "self_employed", "artisan"]},
            ]
        },
        "details": "Bana Kaih provides tailored handholding, bank-linked credit guarantees, and MSP procurement to entrepreneurs and farmers across Mizoram.",
    },
    {
        "slug": "cmhis-nagaland",
        "name": {
            "en": "Chief Minister's Health Insurance Scheme (CMHIS - Nagaland)",
            "hi": "मुख्यमंत्री स्वास्थ्य बीमा योजना (नागालैंड)",
            "or": "ମୁଖ୍ୟମନ୍ତ୍ରୀ ସ୍ୱାସ୍ଥ୍ୟ ବୀମା ଯୋଜନା (ନାଗାଲାଣ୍ଡ)",
        },
        "category": "health",
        "level": "STATE",
        "state": "Nagaland",
        "benefits": {
            "en": "Cashless inpatient health insurance up to Rs. 5,00,000 per family per year across indigenous and resident families of Nagaland.",
            "hi": "नागालैंड के परिवारों को प्रति वर्ष 5 लाख रुपये तक का कैशलेस स्वास्थ्य बीमा।",
            "or": "ନାଗାଲାଣ୍ଡର ପରିବାରଙ୍କୁ ବାର୍ଷିକ ୫ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ନଗଦରହିତ ସ୍ୱାସ୍ଥ୍ୟ ବୀମା |",
        },
        "documents_required": ["Aadhaar Card", "Indigenous Inhabitant / Ration Card"],
        "deadline": None,
        "apply_url": "https://cmhis.nagaland.gov.in/",
        "source_url": "https://nagaland.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Nagaland"},
            ]
        },
        "details": "CMHIS delivers universal cashless hospitalization coverage of Rs. 5 lakh per family in Nagaland.",
    },
    {
        "slug": "ashirwad-shagun-punjab",
        "name": {
            "en": "Ashirwad (Shagun) Financial Assistance Scheme (Punjab)",
            "hi": "आशीर्वाद (शगुन) योजना (पंजाब)",
            "or": "ଆଶୀର୍ବାଦ (ଶଗୁନ) ଯୋଜନା (ପଞ୍ଜାବ)",
            "pa": "ਆਸ਼ੀਰਵਾਦ (ਸ਼ਗੁਨ) ਸਕੀਮ (ਪੰਜਾਬ)",
        },
        "category": "women",
        "level": "STATE",
        "state": "Punjab",
        "benefits": {
            "en": "Marriage grant of Rs. 51,000 for daughters of low-income, SC, BC, EWS, and widow-headed households in Punjab.",
            "hi": "पंजाब के एससी/बीसी/ईडब्ल्यूएस व कम आय वाले परिवारों की बेटियों के विवाह हेतु 51,000 रुपये अनुदान।",
            "or": "ପଞ୍ଜାବର ନିମ୍ନ ଆୟ ପରିବାରର ଝିଅଙ୍କ ବିବାହ ପାଇଁ ୫୧,୦୦୦ ଟଙ୍କା ସହାୟତା |",
            "pa": "ਪੰਜਾਬ ਦੇ ਘੱਟ ਆਮਦਨ ਵਾਲੇ ਅਤੇ ਐਸ.ਸੀ./ਬੀ.ਸੀ. ਪਰਿਵਾਰਾਂ ਦੀਆਂ ਧੀਆਂ ਦੇ ਵਿਆਹ ਲਈ 51,000 ਰੁਪਏ ਸ਼ਗੁਨ।",
        },
        "documents_required": ["Aadhaar Card", "Punjab Residence Proof", "Income Certificate", "Caste Certificate"],
        "deadline": None,
        "apply_url": "https://ashirwad.punjab.gov.in/",
        "source_url": "https://punjab.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Punjab"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "gte", "value": 18},
                {"field": "annual_income", "op": "lte", "value": 100000},
            ]
        },
        "details": "Ashirwad Scheme provides Rs. 51,000 financial assistance to eligible low-income families in Punjab at the marriage of adult daughters.",
    },
    {
        "slug": "cm-kisan-rajasthan",
        "name": {
            "en": "Mukhyamantri Kisan Samman Nidhi (Rajasthan)",
            "hi": "मुख्यमंत्री किसान सम्मान निधि योजना (राजस्थान)",
            "or": "ମୁଖ୍ୟମନ୍ତ୍ରୀ କିଷାନ ସମ୍ମାନ ନିଧି ଯୋଜନା (ରାଜସ୍ଥାନ)",
        },
        "category": "farmer",
        "level": "STATE",
        "state": "Rajasthan",
        "benefits": {
            "en": "Additional Rs. 3,000 per year state top-up over PM-KISAN (total Rs. 9,000/year) for Rajasthan farmers.",
            "hi": "राजस्थान के पीएम-किसान लाभार्थी किसानों को 3,000 रुपये प्रति वर्ष अतिरिक्त राज्य सहायता।",
            "or": "ରାଜସ୍ଥାନର ଚାଷୀଙ୍କୁ PM-KISAN ସହିତ ଅତିରିକ୍ତ ୩,୦୦୦ ଟଙ୍କା ବାର୍ଷିକ ସହାୟତା |",
        },
        "documents_required": ["Jan Aadhaar Card", "Aadhaar Card", "Land Jamabandi Record"],
        "deadline": None,
        "apply_url": "https://agriculture.rajasthan.gov.in/",
        "source_url": "https://rajasthan.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Rajasthan"},
                {"field": "occupation", "op": "eq", "value": "farmer"},
                {"field": "land_acres", "op": "gt", "value": 0},
            ]
        },
        "details": "Rajasthan's CM Kisan Samman Nidhi provides an annual state supplement over Central PM-KISAN directly into farmers' bank accounts.",
    },
    {
        "slug": "aama-yojana-sikkim",
        "name": {
            "en": "Sikkim Aama Yojana (Mothers Financial Empowerment)",
            "hi": "सिक्किम आमा योजना (मातृ सशक्तिकरण)",
            "or": "ସିକ୍କିମ ଆମା ଯୋଜନା",
        },
        "category": "women",
        "level": "STATE",
        "state": "Sikkim",
        "benefits": {
            "en": "Annual financial assistance of Rs. 20,000 to non-working mothers in Sikkim to encourage savings and family welfare.",
            "hi": "सिक्किम की गैर-नौकरीपेशा माताओं को प्रति वर्ष 20,000 रुपये की सीधी आर्थिक सहायता।",
            "or": "ସିକ୍କିମର ଅଣ-ଚାକିରିଆ ମାଆମାନଙ୍କୁ ବାର୍ଷିକ ୨୦,୦୦୦ ଟଙ୍କା ଆର୍ଥିକ ସହାୟତା |",
        },
        "documents_required": ["Sikkim Subject / COI Certificate", "Aadhaar Card", "Bank Passbook"],
        "deadline": None,
        "apply_url": "https://sikkim.gov.in/",
        "source_url": "https://sikkim.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Sikkim"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "occupation", "op": "in", "value": ["homemaker", "unemployed"]},
            ]
        },
        "details": "Sikkim Aama Yojana empowers unemployed mothers aged 18–59 with Rs. 20,000 annual DBT grants.",
    },
    {
        "slug": "kalaignar-magalir-urimai-tn",
        "name": {
            "en": "Kalaignar Magalir Urimai Thogai (Tamil Nadu)",
            "hi": "कलैगनार मगलिर उरिमई थोगई योजना (तमिलनाडु)",
            "or": "କଳାଇଗ୍ନାର ମଗଲିର ଉରିମାଇ ଯୋଜନା (ତାମିଲନାଡୁ)",
            "ta": "கலைஞர் மகளிர் உரிமைத் தொகை திட்டம் (தமிழ்நாடு)",
        },
        "category": "women",
        "level": "STATE",
        "state": "Tamil Nadu",
        "benefits": {
            "en": "Monthly honorarium of Rs. 1,000 directly into bank accounts of eligible women heads of families in Tamil Nadu.",
            "hi": "तमिलनाडु की पात्र परिवार प्रमुख महिलाओं को प्रतिमाह 1,000 रुपये की सीधी सहायता।",
            "or": "ତାମିଲନାଡୁର ଯୋଗ୍ୟ ପରିବାର ମୁଖ୍ୟ ମହିଳାଙ୍କୁ ମାସିକ ୧,୦୦୦ ଟଙ୍କା ସହାୟତା |",
            "ta": "தமிழ்நாட்டில் தகுதியுள்ள குடும்பத் தலைவிகளுக்கு மாதம் ரூ. 1,000 உரிமைத் தொகை.",
        },
        "documents_required": ["Aadhaar Card", "Tamil Nadu Smart Ration Card", "Bank Passbook"],
        "deadline": None,
        "apply_url": "https://kmut.tn.gov.in/",
        "source_url": "https://tn.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Tamil Nadu"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "gte", "value": 21},
                {"field": "annual_income", "op": "lte", "value": 250000},
            ]
        },
        "details": "Kalaignar Magalir Urimai Thogai recognizes women's unpaid household work across Tamil Nadu with a monthly Rs. 1,000 basic income grant.",
    },
    {
        "slug": "rythu-bharosa-telangana",
        "name": {
            "en": "Rythu Bharosa Farmer Investment Support (Telangana)",
            "hi": "रैतु भरोसा किसान सहायता योजना (तेलंगाना)",
            "or": "ରାଇତୁ ଭରୋସା କୃଷକ ସହାୟତା (ତେଲେଙ୍ଗାନା)",
            "te": "రైతు భరోసా పెట్టుబడి సాయం (తెలంగాణ)",
        },
        "category": "farmer",
        "level": "STATE",
        "state": "Telangana",
        "benefits": {
            "en": "Rs. 12,000 per acre per year crop investment support to farmers across Kharif and Rabi seasons in Telangana.",
            "hi": "तेलंगाना के किसानों को खरीफ और रबी फसलों के लिए 12,000 रुपये प्रति एकड़ वार्षिक सहायता।",
            "or": "ତେଲେଙ୍ଗାନାର ଚାଷୀଙ୍କୁ ଏକର ପିଛା ବାର୍ଷିକ ୧୨,୦୦୦ ଟଙ୍କା କୃଷି ସହାୟତା |",
            "te": "తెలంగాణ రైతులకు ఎకరాకు ఏడాదికి రూ. 12,000 పంట పెట్టుబడి సాయం.",
        },
        "documents_required": ["Aadhaar Card", "Bhu Bharati / Dharani Pattadar Passbook", "Bank Passbook"],
        "deadline": None,
        "apply_url": "https://agri.telangana.gov.in/",
        "source_url": "https://telangana.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Telangana"},
                {"field": "occupation", "op": "eq", "value": "farmer"},
                {"field": "land_acres", "op": "gt", "value": 0},
            ]
        },
        "details": "Rythu Bharosa supports agricultural input expenses per acre for landholding farmers and tenant cultivators in Telangana.",
    },
    {
        "slug": "cm-jan-arogya-tripura",
        "name": {
            "en": "Mukhyamantri Jan Arogya Yojana (Tripura)",
            "hi": "मुख्यमंत्री जन आरोग्य योजना (त्रिपुरा)",
            "or": "ମୁଖ୍ୟମନ୍ତ୍ରୀ ଜନ ଆରୋଗ୍ୟ ଯୋଜନା (ତ୍ରିପୁରା)",
            "bn": "মুখ্যমন্ত্রী জন আরোগ্য যোজনা (ত্রিপুরা)",
        },
        "category": "health",
        "level": "STATE",
        "state": "Tripura",
        "benefits": {
            "en": "Universal cashless hospitalization cover up to Rs. 5,00,000 per family per year for families in Tripura not covered under PM-JAY.",
            "hi": "त्रिपुरा के परिवारों को प्रति वर्ष 5 लाख रुपये तक का कैशलेस स्वास्थ्य बीमा कवच।",
            "or": "ତ୍ରିପୁରାର ପରିବାରଙ୍କୁ ବାର୍ଷିକ ୫ ଲକ୍ଷ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ନଗଦରହିତ ସ୍ୱାସ୍ଥ୍ୟ ବୀମା |",
            "bn": "ত্রিপুরার পরিবারগুলির জন্য বার্ষিক ৫ লক্ষ টাকা পর্যন্ত নগদহীন চিকিৎসা সুরক্ষা।",
        },
        "documents_required": ["Aadhaar Card", "Tripura Ration Card"],
        "deadline": None,
        "apply_url": "https://health.tripura.gov.in/",
        "source_url": "https://tripura.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Tripura"},
            ]
        },
        "details": "CMJAY ensures all residual resident families in Tripura receive Rs. 5 lakh annual cashless inpatient care parity with AB-PMJAY.",
    },
    {
        "slug": "kanya-sumangala-up",
        "name": {
            "en": "Mukhyamantri Kanya Sumangala Yojana (Uttar Pradesh)",
            "hi": "मुख्यमंत्री कन्या सुमंगला योजना (उत्तर प्रदेश)",
            "or": "ମୁଖ୍ୟମନ୍ତ୍ରୀ କନ୍ୟା ସୁମଙ୍ଗଳା ଯୋଜନା (ଉତ୍ତରପ୍ରଦେଶ)",
        },
        "category": "women",
        "level": "STATE",
        "state": "Uttar Pradesh",
        "benefits": {
            "en": "Rs. 25,000 milestone-based education and welfare grant for daughters of Uttar Pradesh families with annual income up to Rs. 3 lakh.",
            "hi": "उत्तर प्रदेश के पात्र परिवारों की बेटियों को जन्म से स्नातक प्रवेश तक कुल 25,000 रुपये की सहायता।",
            "or": "ଉତ୍ତରପ୍ରଦେଶର ଯୋଗ୍ୟ ପରିବାରର ଝିଅଙ୍କୁ ଜନ୍ମରୁ ସ୍ନାତକ ପର୍ଯ୍ୟନ୍ତ ୨୫,୦୦୦ ଟଙ୍କା ସହାୟତା |",
        },
        "documents_required": ["Aadhaar Card", "UP Residence Proof", "Income Certificate", "Birth / School Admission Certificate"],
        "deadline": None,
        "apply_url": "https://mksy.up.gov.in/",
        "source_url": "https://up.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Uttar Pradesh"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "annual_income", "op": "lte", "value": 300000},
            ]
        },
        "details": "Kanya Sumangala Yojana promotes female birth survival, immunization, and higher education across six life stages in Uttar Pradesh.",
    },
    {
        "slug": "gaura-devi-uttarakhand",
        "name": {
            "en": "Nanda Gaura Yojana (Uttarakhand)",
            "hi": "नंदा गौरा योजना (उत्तराखंड)",
            "or": "ନନ୍ଦା ଗୌରା ଯୋଜନା (ଉତ୍ତରାଖଣ୍ଡ)",
        },
        "category": "women",
        "level": "STATE",
        "state": "Uttarakhand",
        "benefits": {
            "en": "Rs. 11,000 at birth of a girl child and Rs. 51,000 upon completing Class 12 for eligible families in Uttarakhand.",
            "hi": "उत्तराखंड में बालिका के जन्म पर 11,000 रुपये और 12वीं उत्तीर्ण करने पर 51,000 रुपये की सहायता।",
            "or": "ଉତ୍ତରାଖଣ୍ଡରେ କନ୍ୟା ସନ୍ତାନ ଜନ୍ମରେ ୧୧,୦୦୦ ଓ ଦ୍ୱାଦଶ ପାସ୍ କଲେ ୫୧,୦୦୦ ଟଙ୍କା ସହାୟତା |",
        },
        "documents_required": ["Aadhaar Card", "Uttarakhand Domicile", "Income Certificate", "12th Marksheet / Birth Certificate"],
        "deadline": None,
        "apply_url": "https://nandagaurauk.in/",
        "source_url": "https://uk.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Uttarakhand"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "annual_income", "op": "lte", "value": 150000},
            ]
        },
        "details": "Nanda Gaura merges Nanda Devi and Gaura Devi Kanya Dhan schemes in Uttarakhand to support girls from birth through higher secondary education.",
    },
    {
        "slug": "lakshmir-bhandar-wb",
        "name": {
            "en": "Lakshmir Bhandar Scheme (West Bengal)",
            "hi": "लक्ष्मीर भंडार योजना (पश्चिम बंगाल)",
            "or": "ଲକ୍ଷ୍ମୀର ଭଣ୍ଡାର ଯୋଜନା (ପଶ୍ଚିମବଙ୍ଗ)",
            "bn": "লক্ষ্মীর ভাণ্ডার প্রকল্প (পশ্চিমবঙ্গ)",
        },
        "category": "women",
        "level": "STATE",
        "state": "West Bengal",
        "benefits": {
            "en": "Monthly basic income grant of Rs. 1,200 (SC/ST) or Rs. 1,000 (General/OBC) for adult women aged 25–60 in West Bengal.",
            "hi": "पश्चिम बंगाल की 25–60 वर्ष की महिलाओं को प्रतिमाह 1,000 से 1,200 रुपये की सीधी सहायता।",
            "or": "ପଶ୍ଚିମବଙ୍ଗର ୨୫–୬୦ ବର୍ଷର ମହିଳାଙ୍କୁ ମାସିକ ୧,୦୦୦ ରୁ ୧,୨୦୦ ଟଙ୍କା ସହାୟତା |",
            "bn": "পশ্চিমবঙ্গের ২৫ থেকে ৬০ বছর বয়সী মহিলাদের জন্য প্রতি মাসে ১,০০০ থেকে ১,২০০ টাকা ভাতা।",
        },
        "documents_required": ["Swasthya Sathi Card", "Aadhaar Card", "SC/ST Certificate (if applicable)", "Bank Passbook"],
        "deadline": None,
        "apply_url": "https://socialsecurity.wb.gov.in/",
        "source_url": "https://wb.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "West Bengal"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "between", "value": [25, 60]},
            ]
        },
        "details": "Lakshmir Bhandar empowers women heads of Swasthya Sathi enrolled households across West Bengal with unconditional monthly DBT support.",
    },

    # --- ALL 8 UNION TERRITORIES ---
    {
        "slug": "an-islands-farmer-fisheries",
        "name": {
            "en": "Andaman & Nicobar Islands Fisheries & Coconut Farmer Subsidy",
            "hi": "अंडमान और निकोबार द्वीपसमूह मत्स्य व किसान सहायता योजना",
            "or": "ଆଣ୍ଡାମାନ ଓ ନିକୋବର ମତ୍ସ୍ୟ ଓ କୃଷକ ସହାୟତା ଯୋଜନା",
        },
        "category": "farmer",
        "level": "STATE",
        "state": "Andaman and Nicobar Islands",
        "benefits": {
            "en": "50% capital subsidy on fishing boats, nets, ice boxes, and coconut plantation inputs for A&N Islands farmers and fishers.",
            "hi": "अंडमान व निकोबार के किसानों और मछुआरों को नाव, जाल व कृषि सामग्री पर 50% अनुदान।",
            "or": "ଆଣ୍ଡାମାନ ଓ ନିକୋବରର ଚାଷୀ ଓ ମତ୍ସ୍ୟଜୀବୀଙ୍କୁ ୫୦% ସବସିଡି ସହାୟତା |",
        },
        "documents_required": ["Aadhaar Card", "Islander Identity / Domicile", "Land / Fisher Card"],
        "deadline": None,
        "apply_url": "https://andaman.gov.in/",
        "source_url": "https://fisheries.andaman.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Andaman and Nicobar Islands"},
                {"field": "occupation", "op": "in", "value": ["farmer", "labourer"]},
            ]
        },
        "details": "Supports coastal fishers and island agriculturists across Andaman and Nicobar Islands with equipment and plantation subsidies.",
    },
    {
        "slug": "chandigarh-senior-pension",
        "name": {
            "en": "Chandigarh UT Senior Citizen & Widow Financial Assistance",
            "hi": "चंडीगढ़ वरिष्ठ नागरिक और विधवा पेंशन योजना",
            "or": "ଚଣ୍ଡିଗଡ଼ ବରିଷ୍ଠ ନାଗରିକ ଓ ବିଧବା ପେନସନ ଯୋଜନା",
        },
        "category": "senior_citizen",
        "level": "STATE",
        "state": "Chandigarh",
        "benefits": {
            "en": "Monthly social security pension of Rs. 1,000+ for senior citizens aged 60+ residing in Chandigarh UT.",
            "hi": "चंडीगढ़ के 60+ वर्ष के वरिष्ठ नागरिकों को प्रतिमाह 1,000 रुपये से अधिक पेंशन सहायता।",
            "or": "ଚଣ୍ଡିଗଡ଼ର ୬୦+ ବର୍ଷର ବରିଷ୍ଠ ନାଗରିକଙ୍କୁ ମାସିକ ୧,୦୦୦+ ଟଙ୍କା ପେନସନ |",
        },
        "documents_required": ["Aadhaar Card", "Chandigarh Residence Proof", "Age Proof", "Income Proof"],
        "deadline": None,
        "apply_url": "https://chdsw.gov.in/",
        "source_url": "https://chandigarh.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Chandigarh"},
                {"field": "age", "op": "gte", "value": 60},
                {"field": "annual_income", "op": "lte", "value": 150000},
            ]
        },
        "details": "Administered by the Social Welfare Department of Chandigarh Administration for elderly and vulnerable residents.",
    },
    {
        "slug": "dnhdd-saraswati-sadhana",
        "name": {
            "en": "DNH & DD Girl Student Free Bicycle & Scholarship Scheme",
            "hi": "दादरा व नगर हवेली और दमन व दीव छात्रा साइकिल एवं छात्रवृत्ति योजना",
            "or": "ଦାଦ୍ରା ନଗର ହାଭେଳୀ ଓ ଦମନ ଦିଉ ଛାତ୍ରୀ ସହାୟତା ଯୋଜନା",
        },
        "category": "student",
        "level": "STATE",
        "state": "Dadra and Nagar Haveli and Daman and Diu",
        "benefits": {
            "en": "Free bicycle, textbooks, and post-matric stipend support for girl and tribal students in Dadra and Nagar Haveli and Daman and Diu.",
            "hi": "दादरा-नगर हवेली व दमन-दीव की छात्राओं को मुफ्त साइकिल, पुस्तकें एवं छात्रवृत्ति सहायता।",
            "or": "ଦାଦ୍ରା-ନଗର ହାଭେଳୀ ଓ ଦମନ-ଦିଉର ଛାତ୍ରୀଙ୍କୁ ମାଗଣା ସାଇକେଲ ଓ ଛାତ୍ରବୃତ୍ତି |",
        },
        "documents_required": ["Aadhaar Card", "UT Domicile Proof", "School Bonafide Certificate"],
        "deadline": None,
        "apply_url": "https://ddd.gov.in/",
        "source_url": "https://ddd.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Dadra and Nagar Haveli and Daman and Diu"},
                {"field": "occupation", "op": "eq", "value": "student"},
            ]
        },
        "details": "Promotes secondary and higher education retention among students across DNH & DD.",
    },
    {
        "slug": "mahila-samridhi-delhi",
        "name": {
            "en": "Delhi Mahila Samridhi & Widow Assistance Yojana",
            "hi": "दिल्ली महिला समृद्धि एवं विधवा सहायता योजना",
            "or": "ଦିଲ୍ଲୀ ମହିଳା ସମୃଦ୍ଧି ଯୋଜନା",
        },
        "category": "women",
        "level": "STATE",
        "state": "Delhi",
        "benefits": {
            "en": "Rs. 2,500 monthly financial support to eligible low-income adult women and widows residing in NCT of Delhi.",
            "hi": "दिल्ली की पात्र कम आय वाली महिलाओं और विधवाओं को प्रतिमाह 2,500 रुपये की आर्थिक सहायता।",
            "or": "ଦିଲ୍ଲୀର ଯୋଗ୍ୟ ନିମ୍ନ ଆୟ ମହିଳାଙ୍କୁ ମାସିକ ୨,୫୦୦ ଟଙ୍କା ଆର୍ଥିକ ସହାୟତା |",
        },
        "documents_required": ["Aadhaar Card", "Delhi Voter ID / Residence Proof", "Income Certificate", "Bank Account"],
        "deadline": None,
        "apply_url": "https://edistrict.delhigovt.nic.in/",
        "source_url": "https://delhi.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Delhi"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "age", "op": "gte", "value": 18},
                {"field": "annual_income", "op": "lte", "value": 300000},
            ]
        },
        "details": "Supports women residents of Delhi from lower-income households through e-District DBT verification.",
    },
    {
        "slug": "ladli-beti-jk",
        "name": {
            "en": "Ladli Beti Scheme (Jammu and Kashmir)",
            "hi": "लाड़ली बेटी योजना (जम्मू और कश्मीर)",
            "or": "ଲାଡଲୀ ବେଟୀ ଯୋଜନା (ଜମ୍ମୁ ଓ କାଶ୍ମୀର)",
            "ur": "لاڈلی بیٹی اسکیم (جموں و کشمیر)",
        },
        "category": "women",
        "level": "STATE",
        "state": "Jammu and Kashmir",
        "benefits": {
            "en": "Rs. 1,000 monthly contribution toward a recurring deposit maturing around Rs. 6.5 lakh at age 21 for girls in Jammu and Kashmir.",
            "hi": "जम्मू-कश्मीर में बालिकाओं के नाम 1,000 रुपये प्रतिमाह जमा, 21 वर्ष की आयु पर ~6.5 लाख रुपये।",
            "or": "ଜମ୍ମୁ-କାଶ୍ମୀରର ଝିଅଙ୍କ ପାଇଁ ମାସିକ ୧,୦୦୦ ଟଙ୍କା ଜମା, ୨୧ ବର୍ଷରେ ~୬.୫ ଲକ୍ଷ ଟଙ୍କା |",
            "ur": "جموں و کشمیر میں بچیوں کے لیے ماہانہ 1,000 روپے جمع، 21 سال کی عمر میں تقریباً 6.5 لاکھ روپے۔",
        },
        "documents_required": ["Aadhaar Card", "J&K Domicile Certificate", "Income Proof (<= Rs. 75,000)", "Birth Certificate"],
        "deadline": None,
        "apply_url": "https://jk.gov.in/",
        "source_url": "https://socialwelfarekashmir.jk.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Jammu and Kashmir"},
                {"field": "gender", "op": "eq", "value": "female"},
                {"field": "annual_income", "op": "lte", "value": 100000},
            ]
        },
        "details": "Ladli Beti is a UT-sponsored social security scheme in Jammu and Kashmir aimed at securing girls' education and adulthood savings.",
    },
    {
        "slug": "ladakh-greenhouse-subsidy",
        "name": {
            "en": "Ladakh Solar Greenhouse & Pashmina Livelihood Subsidy",
            "hi": "लद्दाख सोलर ग्रीनहाउस एवं पश्मीना किसान सहायता योजना",
            "or": "ଲଦାଖ ସୋଲାର ଗ୍ରୀନହାଉସ୍ ଓ କୃଷକ ସହାୟତା",
        },
        "category": "farmer",
        "level": "STATE",
        "state": "Ladakh",
        "benefits": {
            "en": "75% subsidy on passive solar greenhouses for year-round winter cultivation and livestock shelter support in Ladakh.",
            "hi": "लद्दाख में बारहमासी खेती के लिए सोलर ग्रीनहाउस पर 75% सब्सिडी और पशुपालन सहायता।",
            "or": "ଲଦାଖରେ ସାରା ବର୍ଷ ଚାଷ ପାଇଁ ସୋଲାର ଗ୍ରୀନହାଉସ୍ ଉପରେ ୭୫% ସବସିଡି |",
        },
        "documents_required": ["Aadhaar Card", "Ladakh Resident Certificate", "Land Holding Proof"],
        "deadline": None,
        "apply_url": "https://ladakh.nic.in/",
        "source_url": "https://ladakh.nic.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Ladakh"},
                {"field": "occupation", "op": "eq", "value": "farmer"},
            ]
        },
        "details": "Enables high-altitude farmers and herders in Leh and Kargil (Ladakh) to cultivate vegetables year-round despite sub-zero winters.",
    },
    {
        "slug": "lakshadweep-coconut-livelihood",
        "name": {
            "en": "Lakshadweep Coconut Growers & Coastal Fisheries Assistance",
            "hi": "लक्षद्वीप नारियल किसान एवं मत्स्य सहायता योजना",
            "or": "ଲକ୍ଷଦ୍ୱୀପ ନଡ଼ିଆ ଚାଷୀ ଓ ମତ୍ସ୍ୟ ସହାୟତା ଯୋଜନା",
            "ml": "ലക്ഷദ്വീപ് തെങ്ങ് കർഷക - മത്സ്യബന്ധന സഹായ പദ്ധതി",
        },
        "category": "farmer",
        "level": "STATE",
        "state": "Lakshadweep",
        "benefits": {
            "en": "Subsidized coconut palm climbing gear, coir processing machinery, and tuna fisheries fuel support in Lakshadweep.",
            "hi": "लक्षद्वीप के नारियल किसानों व मछुआरों को उपकरण, प्रसंस्करण व ईंधन सब्सिडी।",
            "or": "ଲକ୍ଷଦ୍ୱୀପର ନଡ଼ିଆ ଚାଷୀ ଓ ମତ୍ସ୍ୟଜୀବୀଙ୍କୁ ଯନ୍ତ୍ରପାତି ସବସିଡି |",
            "ml": "ലക്ഷദ്വീപിലെ തെങ്ങ് കർഷകർക്കും മത്സ്യത്തൊഴിലാളികൾക്കും സബ്സിഡി സഹായം.",
        },
        "documents_required": ["Aadhaar Card", "Islander Certificate", "Bank Account"],
        "deadline": None,
        "apply_url": "https://lakshadweep.gov.in/",
        "source_url": "https://lakshadweep.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Lakshadweep"},
                {"field": "occupation", "op": "in", "value": ["farmer", "artisan", "labourer"]},
            ]
        },
        "details": "Provides direct livelihood equipment subsidies to coconut growers, artisans, and fishers across Lakshadweep islands.",
    },
    {
        "slug": "kamarajar-financial-assistance-puducherry",
        "name": {
            "en": "Perunthalaivar Kamarajar Higher Education Assistance (Puducherry)",
            "hi": "पेरुंथलैवर कामराजर उच्च शिक्षा सहायता योजना (पुदुचेरी)",
            "or": "କାମରାଜର ଉଚ୍ଚଶିକ୍ଷା ସହାୟତା (ପୁଦୁଚେରୀ)",
            "ta": "பெருந்தலைவர் காமராஜர் உயர்கல்வி நிதியுதவித் திட்டம் (புதுச்சேரி)",
        },
        "category": "student",
        "level": "STATE",
        "state": "Puducherry",
        "benefits": {
            "en": "Tuition fee reimbursement up to Rs. 40,000/year for CENTAC-admitted degree and professional students in Puducherry.",
            "hi": "पुदुचेरी के स्नातक एवं व्यावसायिक छात्रों को प्रति वर्ष 40,000 रुपये तक शिक्षण शुल्क सहायता।",
            "or": "ପୁଦୁଚେରୀର ଉଚ୍ଚଶିକ୍ଷା ଛାତ୍ରଛାତ୍ରୀଙ୍କୁ ବାର୍ଷିକ ୪୦,୦୦୦ ଟଙ୍କା ପର୍ଯ୍ୟନ୍ତ ଫି ସହାୟତା |",
            "ta": "புதுச்சேரி மாணவர்களுக்கு உயர்கல்வி கல்விக் கட்டண நிதியுதவி ஆண்டுக்கு ரூ. 40,000 வரை.",
        },
        "documents_required": ["Aadhaar Card", "Puducherry Residence Certificate", "CENTAC Allotment Order", "College Bonafide"],
        "deadline": None,
        "apply_url": "https://www.centacpuducherry.in/",
        "source_url": "https://py.gov.in/",
        "active": True,
        "rule": {
            "all": [
                {"field": "state", "op": "eq", "value": "Puducherry"},
                {"field": "occupation", "op": "eq", "value": "student"},
                {"field": "annual_income", "op": "lte", "value": 450000},
            ]
        },
        "details": "Supports Puducherry students admitted via CENTAC in engineering, medicine, nursing, and arts/science degree courses.",
    },
]
