import { getLanguageMeta } from "@/lib/languages";

export type Lang = string;

export const LANG_LABELS: Record<string, string> = {
  en: "English",
  hi: "हिन्दी",
  or: "ଓଡ଼ିଆ",
};

const BASE_EN: Record<string, string> = {
  brand: "SahayAI",
  tagline: "Pan-India 22-Language Scheme Finder",
  navChat: "Assistant",
  navSchemes: "Schemes",
  navOffices: "Offices",
  navProfile: "Profile",
  navAdmin: "Admin",
  navLogin: "Sign In",
  navLogout: "Sign Out",
  navHowWeDecided: "How We Decided",
  navIntermediary: "CSC Mode",
  notGovtPortal: "Informational Guide · Not an Official Government Portal",
  heroTitle: "Find Welfare Schemes Matched to Your Situation",
  heroSub:
    "AI extracts your details, official rules decide eligibility, and you confirm every fact. Supports English & 22 Scheduled Languages.",
  chatPlaceholder:
    "Describe your situation in any language (e.g., I am a college student with Rs 1.5 lakh family annual income, or I am a farmer in Odisha with 2 acres...)",
  send: "Find Schemes",
  voiceStart: "Speak",
  voiceStop: "Listening...",
  eligible: "Confirmed",
  needInfo: "Possible / Need Info",
  notEligible: "Not Eligible",
  downloadChecklist: "Download Checklist PDF",
  helpfulYes: "Helpful",
  helpfulNo: "Not Helpful",
  citations: "Official Sources",
  signInPrompt: "Privacy-First Guest Mode active (saved locally). Optional sign-in syncs trackers & reminders across devices.",
  activeConsultation: "Active Check · Rules Verified + Official Sources",
  newChat: "New Chat",
  citizenProfile: "Understood Profile:",
  missingPrefix: "Needs info",
  unlocksSchemes: "schemes",
  officeBtn: "Nearest Office",
  remindBtn: "Remind",
  pdfBtn: "Checklist PDF",
  listenBtn: "Listen",
  viewRuleProof: "How We Decided & Sources",
  whatIfBtn: "What-If Simulator",
  allIndiaState: "All India",
  sample1: "I am a woman aged 32 in Maharashtra with Rs 1.8 lakh family annual income.",
  sample2: "मैं अनुसूचित जाति का छात्र हूँ, परिवार की वार्षिक आय 1.5 लाख रुपये है।",
  sample3: "ମୁଁ ଓଡ଼ିଶାର ଜଣେ ମହିଳା, ମୋ ବୟସ ୩୦ ବର୍ଷ, ବାର୍ଷିକ ଆୟ ୧.୫ ଲକ୍ଷ ଟଙ୍କା।",
  sample4: "தமிழ்நாட்டில் 32 வயது பெண், குடும்ப ஆண்டு வருமானம் 1.5 லட்சம் ரூபாய்.",
};

const REGIONAL_OVERRIDES: Record<string, Partial<Record<string, string>>> = {
  hi: {
    brand: "सहायAI",
    tagline: "अखिल भारतीय 22-भाषा योजना सहायक",
    navChat: "सहायक",
    navSchemes: "योजनाएं",
    navOffices: "कार्यालय",
    navProfile: "प्रोफ़ाइल",
    navAdmin: "एडमिन",
    navLogin: "लॉग इन",
    navLogout: "लॉग आउट",
    heroTitle: "भारत भर की केंद्र, राज्य व केंद्र शासित प्रदेश योजनाएं खोजें",
    heroSub:
      "हिन्दी, अंग्रेजी या भारत की सभी 22 अनुसूचित भाषाओं में पूछें। पात्रता की जांच सटीक नियम इंजन द्वारा की जाती है।",
    chatPlaceholder:
      "हिन्दी या किसी भी भारतीय भाषा में पूछें (जैसे: मैं उत्तर प्रदेश / ओडिशा का किसान हूँ...)",
    send: "भेजें",
    voiceStart: "बोलें",
    voiceStop: "सुन रहा है...",
    eligible: "पात्र",
    needInfo: "जानकारी चाहिए",
    notEligible: "अपात्र",
    helpfulYes: "उपयोगी",
    helpfulNo: "अनुपयोगी",
    citations: "आधिकारिक स्रोत",
    signInPrompt: "चैट करने और प्रोफ़ाइल सहेजने के लिए लॉग इन करें",
    activeConsultation: "सक्रिय परामर्श · सटीक नियम इंजन + बहुभाषी RAG",
    newChat: "नई चैट",
    citizenProfile: "नागरिक प्रोफ़ाइल:",
    missingPrefix: "आवश्यक जानकारी",
    unlocksSchemes: "योजनाएं",
    officeBtn: "कार्यालय",
    remindBtn: "रिमाइंडर",
    listenBtn: "सुनें",
    viewRuleProof: "नियम प्रमाण देखें",
    whatIfBtn: "What-If सिम्युलेटर",
    allIndiaState: "सम्पूर्ण भारत",
    sample1: "मैं उत्तर प्रदेश की महिला हूँ, आयु 32 वर्ष, वार्षिक आय 1.5 लाख रुपये।",
    sample2: "मैं अनुसूचित जाति का छात्र हूँ, आय 1.5 लाख रुपये है।",
    sample3: "मेरे पास 2 एकड़ जमीन है, मुझे कौन सी किसान योजनाएं मिलेंगी?",
    sample4: "मध्य प्रदेश लाड़ली बहना और आयुष्मान भारत के नियम दिखाएं।",
  },
  or: {
    brand: "ସହାୟAI",
    tagline: "ସର୍ବଭାରତୀୟ ୨୨-ଭାଷୀ ଯୋଜନା ସହାୟକ",
    navChat: "ସହାୟକ",
    navSchemes: "ଯୋଜନା",
    navOffices: "କାର୍ଯ୍ୟାଳୟ",
    navProfile: "ପ୍ରୋଫାଇଲ୍",
    navAdmin: "ଆଡମିନ୍",
    navLogin: "ଲଗଇନ୍",
    navLogout: "ଲଗଆଉଟ୍",
    heroTitle: "ଭାରତର ସମସ୍ତ କେନ୍ଦ୍ର ଓ ରାଜ୍ୟ ସରକାରୀ ଯୋଜନା ଖୋଜନ୍ତୁ",
    heroSub:
      "ଓଡ଼ିଆ, ଇଂରାଜୀ କିମ୍ବା ଭାରତର ୨୨ଟି ସ୍ୱୀକୃତ ଭାଷାରେ ପଚାରନ୍ତୁ। ଯୋଗ୍ୟତା ସଠିକ୍ ନିୟମ ଇଞ୍ଜିନ୍ ଦ୍ୱାରା ନିର୍ଣ୍ଣୟ ହୁଏ।",
    chatPlaceholder: "ଓଡ଼ିଆ କିମ୍ବା ଅନ୍ୟ ଭାରତୀୟ ଭାଷାରେ ଲେଖନ୍ତୁ (ଯଥା: ମୁଁ ଓଡ଼ିଶାର କୃଷକ...)",
    send: "ପଠାନ୍ତୁ",
    voiceStart: "କହନ୍ତୁ",
    voiceStop: "ଶୁଣୁଛି...",
    eligible: "ଯୋଗ୍ୟ",
    needInfo: "ଅଧିକ ତଥ୍ୟ ଆବଶ୍ୟକ",
    notEligible: "ଅଯୋଗ୍ୟ",
    helpfulYes: "ଉପଯୋଗୀ",
    helpfulNo: "ଅନୁପଯୋଗୀ",
    citations: "ସରକାରୀ ସୂତ୍ର",
    signInPrompt: "ଚାଟ୍ ଓ ପ୍ରୋଫାଇଲ୍ ସେଭ୍ କରିବାକୁ ଲଗଇନ୍ କରନ୍ତୁ",
    activeConsultation: "ସକ୍ରିୟ ପରାମର୍ଶ · ସଠିକ୍ ନିୟମ ଇଞ୍ଜିନ୍ + ବହୁଭାଷୀ RAG",
    newChat: "ନୂଆ ଚାଟ୍",
    citizenProfile: "ନାଗରିକ ପ୍ରୋଫାଇଲ୍:",
    missingPrefix: "ଆବଶ୍ୟକ ତଥ୍ୟ",
    unlocksSchemes: "ଯୋଜନା",
    officeBtn: "କାର୍ଯ୍ୟାଳୟ",
    remindBtn: "ସ୍ମାରକ",
    listenBtn: "ଶୁଣନ୍ତୁ",
    viewRuleProof: "ନିୟମ ପ୍ରମାଣ ଦେଖନ୍ତୁ",
    whatIfBtn: "What-If ସିମୁଲେଟର",
    allIndiaState: "ସାରା ଭାରତ",
    sample1: "ମୁଁ ଓଡ଼ିଶାର ଜଣେ ମହିଳା, ମୋ ବୟସ ୩୦ ବର୍ଷ, ବାର୍ଷିକ ଆୟ ୧.୫ ଲକ୍ଷ।",
    sample2: "ମୁଁ ଓଡ଼ିଶାର ଜଣେ ଚାଷୀ, ମୋର ୨ ଏକର ଜମି ଅଛି।",
    sample3: "ମୁଁ SC ଛାତ୍ର, ବାର୍ଷିକ ଆୟ ୧.୨ ଲକ୍ଷ ଟଙ୍କା।",
    sample4: "ସୁଭଦ୍ରା ଯୋଜନା ଏବଂ ଗୋପବନ୍ଧୁ ଜନ ଆରୋଗ୍ୟ ଯୋଜନାର ନିୟମ ଦେଖାନ୍ତୁ।",
  },
  ta: {
    heroTitle: "இந்தியா முழுவதும் உள்ள மத்திய & மாநில நலத்திட்டங்களை கண்டறியுங்கள்",
    heroSub:
      "தமிழ், ஆங்கிலம் அல்லது இந்தியாவின் 22 அட்டவணை மொழிகளில் கேளுங்கள். தகுதி விதி இயந்திரத்தால் துல்லியமாக சரிபார்க்கப்படுகிறது.",
    chatPlaceholder: "தமிழில் அல்லது பிற இந்திய மொழியில் கேளுங்கள் (எ.கா: தமிழ்நாட்டில் பெண், வயது 32...)",
    send: "அனுப்பு",
    voiceStart: "பேசு",
    eligible: "தகுதியுள்ளவை",
    needInfo: "தகவல் தேவை",
    notEligible: "தகுதியற்றவை",
    viewRuleProof: "விதி சான்று",
    whatIfBtn: "What-If சிமுலேட்டர்",
    sample1: "தமிழ்நாட்டில் பெண், வயது 32, ஆண்டு வருமானம் 1.5 லட்சம்",
    sample2: "தமிழ்நாட்டில் 32 வயது பெண், குடும்ப ஆண்டு வருமானம் 1.5 லட்சம் ரூபாய்.",
    sample3: "நான் விவசாயி, 2 ஏக்கர் நிலம் உள்ளது, எந்த திட்டங்கள் கிடைக்கும்?",
    sample4: "நான் SC மாணவன், குடும்ப வருமானம் 1.5 லட்சம்.",
  },
  te: {
    heroTitle: "భారతదేశవ్యాప్తంగా కేంద్ర మరియు రాష్ట్ర సంక్షేమ పథకాలను కనుగొనండి",
    heroSub:
      "తెలుగు, ఇంగ్లీష్ లేదా భారతదేశంలోని 22 షెడ్యూల్డ్ భాషలలో అడగండి. అర్హత ఖచ్చితమైన నియమాల ఇంజిన్ ద్వారా నిర్ధారించబడుతుంది.",
    chatPlaceholder: "తెలుగులో లేదా ఇతర భారతీయ భాషలో అడగండి (ఉదా: తెలంగాణలో రైతు, 2 ఎకరాలు...)",
    send: "పంపండి",
    voiceStart: "మాట్లాడండి",
    viewRuleProof: "నియమ రుజువు",
    whatIfBtn: "What-If సిమ్యులేటర్",
    sample1: "తెలంగాణలో రైతు, 2 ఎకరాల భూమి",
    sample2: "ఆంధ్రప్రదేశ్‌లో రైతుకు అన్నదాత సుఖీభవ పథకం వివరాలు చెప్పండి",
    sample3: "నేను SC విద్యార్థిని, కుటుంబ ఆదాయం 1.5 లక్షలు.",
    sample4: "I am a woman aged 32 in Telangana with Rs 1.8 lakh income.",
  },
  bn: {
    heroTitle: "সারা ভারতের কেন্দ্রীয় ও রাজ্য সরকারি প্রকল্প খুঁজুন",
    heroSub:
      "বাংলা, ইংরেজি বা ভারতের ২২টি স্বীকৃত ভাষায় প্রশ্ন করুন। যোগ্যতা নির্ভুল নিয়ম ইঞ্জিন দ্বারা যাচাই করা হয়।",
    chatPlaceholder: "বাংলায় বা অন্য যেকোনো ভারতীয় ভাষায় লিখুন (যেমন: পশ্চিমবঙ্গের মহিলা, বয়স ৩৫...)",
    send: "পাঠান",
    voiceStart: "বলুন",
    viewRuleProof: "নিয়ম প্রমাণ",
    whatIfBtn: "What-If সিমুলেটর",
    sample1: "পশ্চিমবঙ্গের মহিলা, বয়স ৩৫",
    sample2: "লক্ষ্মীর ভাণ্ডার প্রকল্পে মাসে কত টাকা পাওয়া যায়?",
    sample3: "আমি একজন কৃষক, ২ একর জমি আছে, আয় ১.৫ লক্ষ টাকা।",
    sample4: "আমি SC ছাত্র, বার্ষিক আয় ১.৫ লক্ষ টাকা।",
  },
  mr: {
    heroTitle: "संपूर्ण भारतातील केंद्र व राज्य सरकारी योजना शोधा",
    heroSub:
      "मराठी, इंग्रजी किंवा भारताच्या २२ अनुसूचित भाषांमध्ये विचारा. पात्रता अचूक नियम इंजिनद्वारे तपासली जाते.",
    chatPlaceholder: "मराठीत किंवा इतर भारतीय भाषेत विचारा (उदा: महाराष्ट्रातील महिला, वय 32...)",
    send: "पाठवा",
    voiceStart: "बोला",
    viewRuleProof: "नियम पुरावा",
    whatIfBtn: "What-If सिम्युलेटर",
    sample1: "महाराष्ट्रातील महिला, वय 32, वार्षिक उत्पन्न 1.8 लाख",
    sample2: "माझी लाडकी बहीण योजनेत दरमहा किती मदत मिळते?",
    sample3: "मी महाराष्ट्रातील शेतकरी आहे, 2 एकर जमीन आहे.",
    sample4: "मी SC विद्यार्थी आहे, कुटुंबाचे उत्पन्न 1.5 लाख रुपये आहे.",
  },
  gu: {
    heroTitle: "સમગ્ર ભારતની કેન્દ્ર અને રાજ્ય કલ્યાણકારી યોજનાઓ શોધો",
    heroSub:
      "ગુજરાતી, અંગ્રેજી અથવા ભારતની 22 અનુસૂચિત ભાષાઓમાં પૂછો. પાત્રતા નિયમ એન્જિન દ્વારા ચોક્કસ ચકાસવામાં આવે છે.",
    chatPlaceholder: "ગુજરાતીમાં પૂછો (દા.ત., હું ગુજરાતનો ખેડૂત છું...)",
    send: "મોકલો",
    viewRuleProof: "નિયમ પુરાવો",
    sample1: "હું ગુજરાતની વિદ્યાર્થિની છું, વાર્ષિક આવક 1.5 લાખ છે.",
    sample2: "હું ખેડૂત છું, મારી પાસે 2 એકર જમીન છે.",
    sample3: "નમો લક્ષ્મી યોજના હેઠળ ગુજરાતમાં કેટલી સહાય મળે છે?",
    sample4: "What Central health and housing schemes apply for Rs 2 lakh income?",
  },
  kn: {
    heroTitle: "ಭಾರತದಾದ್ಯಂತ ಕೇಂದ್ರ ಮತ್ತು ರಾಜ್ಯ ಕಲ್ಯಾಣ ಯೋಜನೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ",
    heroSub:
      "ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್ ಅಥವಾ ಭಾರತದ 22 ಅನುಸೂಚಿತ ಭಾಷೆಗಳಲ್ಲಿ ಕೇಳಿ. ಅರ್ಹತೆಯನ್ನು ನಿಯಮ ಎಂಜಿನ್ ನಿಖರವಾಗಿ ಪರಿಶೀಲಿಸುತ್ತದೆ.",
    chatPlaceholder: "ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ (ಉದಾ: ಕರ್ನಾಟಕದಲ್ಲಿ ಗೃಹಲಕ್ಷ್ಮಿ ಯೋಜನೆ...)",
    send: "ಕಳುಹಿಸಿ",
    sample1: "ಕರ್ನಾಟಕದಲ್ಲಿ ಮಹಿಳೆ, ವಯಸ್ಸು 34, ವಾರ್ಷಿಕ ಆದಾಯ 1.5 ಲಕ್ಷ",
    sample2: "ಕರ್ನಾಟಕದಲ್ಲಿ ಗೃಹಲಕ್ಷ್ಮಿ ಯೋಜನೆಯ ಮಾಸಿಕ ಸಹಾಯಧನ ಎಷ್ಟು?",
    sample3: "ನಾನು ರೈತ, 2 ಎಕರೆ ಜಮೀನು ಇದೆ.",
    sample4: "ಯುವ ನಿಧಿ ಯೋಜನೆಯ ಅರ್ಹತಾ ನಿಯಮಗಳು ಯಾವುವು?",
  },
  ml: {
    heroTitle: "ഇന്ത്യയിലുടനീളമുള്ള കേന്ദ്ര-സംസ്ഥാന ക്ഷേമ പദ്ധതികൾ കണ്ടെത്തൂ",
    heroSub:
      "മലയാളം, ഇംഗ്ലീഷ് അല്ലെങ്കിൽ ഇന്ത്യയിലെ 22 ഔദ്യോഗിക ഭാഷകളിൽ ചോദിക്കൂ. യോഗ്യത കൃത്യമായ റൂൾ എഞ്ചിൻ വഴി പരിശോധിക്കുന്നു.",
    chatPlaceholder: "മലയാളത്തിൽ ചോദിക്കൂ (ഉദാ: കേരളത്തിൽ കാരുണ്യ ആരോഗ്യ സുരക്ഷാ പദ്ധതി...)",
    send: "അയയ്ക്കുക",
    sample1: "കേരളത്തിൽ 35 വയസ്സുള്ള സ്ത്രീ, വാർഷിക വരുമാനം 1.5 ലക്ഷം",
    sample2: "കേരളത്തിൽ കാരുണ്യ ആരോഗ്യ സുരക്ഷാ പദ്ധതിയുടെ ചികിത്സാ പരിധി എത്രയാണ്?",
    sample3: "ഞാൻ കർഷകനാണ്, 2 ഏക്കർ ഭൂമിയുണ്ട്.",
    sample4: "I am an SC student with family income Rs 1.5 lakh.",
  },
  pa: {
    heroTitle: "ਭਾਰਤ ਭਰ ਦੀਆਂ ਕੇਂਦਰੀ ਅਤੇ ਰਾਜ ਭਲਾਈ ਯੋਜਨਾਵਾਂ ਖੋਜੋ",
    heroSub:
      "ਪੰਜਾਬੀ, ਅੰਗਰੇਜ਼ੀ ਜਾਂ ਭਾਰਤ ਦੀਆਂ 22 ਅਨੁਸੂਚਿਤ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ ਪੁੱਛੋ। ਯੋਗਤਾ ਦੀ ਜਾਂਚ ਨਿਯਮ ਇੰਜਣ ਦੁਆਰਾ ਕੀਤੀ ਜਾਂਦੀ ਹੈ।",
    chatPlaceholder: "ਪੰਜਾਬੀ ਵਿੱਚ ਪੁੱਛੋ (ਜਿਵੇਂ: ਪੰਜਾਬ ਵਿੱਚ ਆਸ਼ੀਰਵਾਦ ਸ਼ਗਨ ਯੋਜਨਾ...)",
    send: "ਭੇਜੋ",
    sample1: "ਪੰਜਾਬ ਵਿੱਚ 30 ਸਾਲ ਦੀ ਔਰਤ, ਸਾਲਾਨਾ ਆਮਦਨ 1.2 ਲੱਖ",
    sample2: "ਪੰਜਾਬ ਵਿੱਚ ਆਸ਼ੀਰਵਾਦ ਸ਼ਗਨ ਯੋਜਨਾ ਤਹਿਤ ਕਿੰਨੀ ਸਹਾਇਤਾ ਮਿਲਦੀ ਹੈ?",
    sample3: "ਮੈਂ ਕਿਸਾਨ ਹਾਂ, ਮੇਰੇ ਕੋਲ 2 ਏਕੜ ਜ਼ਮੀਨ ਹੈ।",
    sample4: "What central scholarships and housing schemes am I eligible for?",
  },
  ur: {
    heroTitle: "پورے بھارت کی مرکزی اور ریاستی فلاحی اسکیمیں دریافت کریں",
    heroSub:
      "اردو، انگریزی یا بھارت کی 22 شیڈولڈ زبانوں میں پوچھیں۔ اہلیت کی جانچ درست رول انجن سے کی جاتی ہے۔",
    chatPlaceholder: "اردو یا کسی بھی ہندوستانی زبان میں پوچھیں...",
    send: "بھیجیں",
    sample1: "جموں و کشمیر میں بچی کے لیے لاڈلی بیٹی اسکیم کی تفصیلات بتائیں",
    sample2: "میں کسان ہوں، میرے پاس 2 ایکڑ زمین ہے اور سالانہ آمدنی 1.5 لاکھ ہے۔",
    sample3: "I am a woman aged 32 in Telangana with Rs 1.8 lakh income.",
    sample4: "What scholarships and health cover schemes apply to Rs 2 lakh income?",
  },
  as: {
    heroTitle: "সমগ্ৰ ভাৰতৰ কেন্দ্ৰীয় আৰু ৰাজ্যিক কল্যাণমূলক আঁচনিসমূহ বিচাৰক",
    heroSub:
      "অসমীয়া, ইংৰাজী বা ভাৰতৰ ২২টা অনুসূচিত ভাষাত সোধক। যোগ্যতা নিৰ্ভুল নিয়ম ইঞ্জিনৰ দ্বাৰা পৰীক্ষা কৰা হয়।",
    chatPlaceholder: "অসমীয়া বা যিকোনো ভাৰতীয় ভাষাত লিখক...",
    send: "পঠিয়াওক",
    sample1: "অসমত অৰুণোদয় আঁচনিৰ অধীনত মাহে কিমান টকা পোৱা যায়?",
    sample2: "মই অসমৰ এজন কৃষক, মোৰ ২ একৰ মাটি আছে।",
    sample3: "আমি একজন SC ছাত্র, বার্ষিক আয় ১.৫ লক্ষ।",
    sample4: "I am a farmer in Assam with 2 acres of land and Rs 1.5 lakh income.",
  },
};

export const UI_TEXT: Record<string, Record<string, string>> = Object.fromEntries(
  Object.entries({ en: {}, ...REGIONAL_OVERRIDES }).map(([code, override]) => [
    code,
    { ...BASE_EN, ...override },
  ])
);

export function getUiText(lang: string): Record<string, string> {
  if (UI_TEXT[lang]) {
    return UI_TEXT[lang];
  }
  const meta = getLanguageMeta(lang);
  if (meta && meta.code !== "en") {
    return {
      ...BASE_EN,
      heroSub: `Active language: ${meta.nativeName} (${meta.englishName} · ${meta.script}). Type or speak in ${meta.nativeName} or English—eligibility is verified deterministically with official PDF proof.`,
      chatPlaceholder: `Ask in ${meta.nativeName} (${meta.englishName}) or English across all 36 States & UTs...`,
      sample1: `[${meta.nativeName}] I am a woman aged 32 in Maharashtra with Rs 1.8 lakh income.`,
      sample2: `[${meta.nativeName}] I am an SC college student with Rs 1.5 lakh family income.`,
      sample3: `[${meta.nativeName}] I am a farmer with 2 acres land and Rs 1.2 lakh income.`,
      sample4: `[${meta.nativeName}] Senior citizen aged 65 with Rs 1 lakh annual income.`,
    };
  }
  return BASE_EN;
}

export const FIELD_QUESTION_PROMPTS: Record<string, Record<string, string>> = {
  en: {
    occupation: "What is your primary occupation?",
    state: "Which Indian state or union territory do you live in?",
    age: "What is your age?",
    annual_income: "What is your family annual income?",
    gender: "What is your gender?",
    social_category: "What is your social category?",
    course_level: "Which course level are you currently pursuing?",
    notified_institution: "Are you admitted to a recognized / PM-Vidyalaxmi notified institution?",
    secc_bpl_eligible: "Does your family hold a BPL, Antyodaya, or SECC PM-JAY card?",
    pregnant_lactating: "Are you currently pregnant or a lactating mother?",
    ex_servicemen_dependent: "Are you a dependent or widow of an Ex-Serviceman?",
    land_acres: "How many acres of land does your family own?",
    education_level: "What is your highest completed education level?",
    residence_type: "Do you live in an urban or rural area?",
    owns_pucca_house: "Does your family own a pucca house?",
    marital_status: "What is your marital status?",
    disability: "Do you have a certified disability?",
    district: "Which district do you live in?",
  },
  hi: {
    occupation: "आपका मुख्य व्यवसाय क्या है?",
    state: "आप किस राज्य या केंद्र शासित प्रदेश में रहते हैं?",
    age: "आपकी आयु कितनी है?",
    annual_income: "आपके परिवार की वार्षिक आय कितनी है?",
    gender: "आपका लिंग क्या है?",
    social_category: "आपकी सामाजिक श्रेणी क्या है?",
    land_acres: "आपके परिवार के पास कितनी एकड़ भूमि है?",
    education_level: "आपकी शैक्षणिक योग्यता क्या है?",
    residence_type: "क्या आप शहरी या ग्रामीण क्षेत्र में रहते हैं?",
    owns_pucca_house: "क्या आपके परिवार के पास पक्का मकान है?",
    marital_status: "आपकी वैवाहिक स्थिति क्या है?",
    disability: "क्या आपके पास प्रमाणित दिव्यांगता है?",
    district: "आप किस जिले में रहते हैं?",
  },
  or: {
    occupation: "ଆପଣଙ୍କ ମୁଖ୍ୟ ବୃତ୍ତି କ’ଣ?",
    state: "ଆପଣ କେଉଁ ରାଜ୍ୟ କିମ୍ବା କେନ୍ଦ୍ରଶାସିତ ଅଞ୍ଚଳରେ ରୁହନ୍ତି?",
    age: "ଆପଣଙ୍କ ବୟସ କେତେ?",
    annual_income: "ଆପଣଙ୍କ ପରିବାରର ବାର୍ଷିକ ଆୟ କେତେ?",
    gender: "ଆପଣଙ୍କ ଲିଙ୍ଗ କ’ଣ?",
    social_category: "ଆପଣଙ୍କ ସାମାଜିକ ଶ୍ରେଣୀ କ’ଣ?",
    land_acres: "ଆପଣଙ୍କ ପରିବାର ପାଖରେ କେତେ ଏକର ଜମି ଅଛି?",
    education_level: "ଆପଣଙ୍କ ଶିକ୍ଷାଗତ ଯୋଗ୍ୟତା କ’ଣ?",
    residence_type: "ଆପଣ ସହରାଞ୍ଚଳ ନା ଗ୍ରାମାଞ୍ଚଳରେ ରୁହନ୍ତି?",
    owns_pucca_house: "ଆପଣଙ୍କ ପରିବାରର ପକ୍କା ଘର ଅଛି କି?",
    marital_status: "ଆପଣଙ୍କ ବୈବାହିକ ସ୍ଥିତି କ’ଣ?",
    disability: "ଆପଣଙ୍କର ପ୍ରମାଣିତ ଦିବ୍ୟାଙ୍ଗତା ଅଛି କି?",
    district: "ଆପଣ କେଉଁ ଜିଲ୍ଲାରେ ରୁହନ୍ତି?",
  },
};

export const QUICK_REPLY_CHIPS: Record<
  string,
  Record<string, { label: string; reply: string }[]>
> = {
  en: {
    state: [
      { label: "Odisha", reply: "I live in Odisha." },
      { label: "Maharashtra", reply: "I live in Maharashtra." },
      { label: "Tamil Nadu", reply: "I live in Tamil Nadu." },
      { label: "Uttar Pradesh", reply: "I live in Uttar Pradesh." },
    ],
    residence_type: [
      { label: "Urban", reply: "I live in an urban area." },
      { label: "Rural", reply: "I live in a rural village." },
    ],
    owns_pucca_house: [
      { label: "No Pucca House", reply: "I have no pucca house." },
      { label: "Own Pucca House", reply: "I already have a pucca house." },
    ],
    social_category: ["GENERAL", "OBC", "SC", "ST", "EWS"].map((c) => ({
      label: c,
      reply: `My social category is ${c}.`,
    })),
    gender: [
      { label: "Female", reply: "I am female." },
      { label: "Male", reply: "I am male." },
    ],
    disability: [
      { label: "No", reply: "No certified disability." },
      { label: "Yes", reply: "Yes, I have a certified disability." },
    ],
  },
  hi: {
    state: [
      { label: "उत्तर प्रदेश", reply: "मैं उत्तर प्रदेश में रहता/रहती हूँ।" },
      { label: "महाराष्ट्र", reply: "मैं महाराष्ट्र में रहता/रहती हूँ।" },
      { label: "ओडिशा", reply: "मैं ओडिशा में रहता/रहती हूँ।" },
    ],
    residence_type: [
      { label: "शहरी (Urban)", reply: "मैं शहरी क्षेत्र में रहता/रहती हूँ।" },
      { label: "ग्रामीण (Rural)", reply: "मैं ग्रामीण क्षेत्र में रहता/रहती हूँ।" },
    ],
    owns_pucca_house: [
      { label: "पक्का मकान नहीं", reply: "मेरे पास पक्का मकान नहीं है।" },
      { label: "पक्का मकान है", reply: "मेरे पास पहले से पक्का मकान है।" },
    ],
    social_category: ["GENERAL", "OBC", "SC", "ST", "EWS"].map((c) => ({
      label: c,
      reply: `मेरी सामाजिक श्रेणी ${c} है।`,
    })),
    gender: [
      { label: "महिला", reply: "मैं महिला हूँ।" },
      { label: "पुरुष", reply: "मैं पुरुष हूँ।" },
    ],
    disability: [
      { label: "नहीं", reply: "मैं दिव्यांग नहीं हूँ।" },
      { label: "हाँ", reply: "हाँ, मेरे पास प्रमाणित दिव्यांगता है।" },
    ],
  },
  or: {
    state: [
      { label: "ଓଡ଼ିଶା (Odisha)", reply: "ମୁଁ ଓଡ଼ିଶାରେ ରୁହେ।" },
      { label: "ମହାରାଷ୍ଟ୍ର", reply: "I live in Maharashtra." },
    ],
    residence_type: [
      { label: "ସହରାଞ୍ଚଳ (Urban)", reply: "ମୁଁ ସହରାଞ୍ଚଳରେ ରୁହେ।" },
      { label: "ଗ୍ରାମାଞ୍ଚଳ (Rural)", reply: "ମୁଁ ଗ୍ରାମାଞ୍ଚଳରେ ରୁହେ।" },
    ],
    owns_pucca_house: [
      { label: "ପକ୍କା ଘର ନାହିଁ", reply: "ମୋର ପକ୍କା ଘର ନାହିଁ।" },
      { label: "ପକ୍କା ଘର ଅଛି", reply: "ମୋର ପକ୍କା ଘର ଅଛି।" },
    ],
    social_category: ["GENERAL", "OBC", "SC", "ST", "EWS"].map((c) => ({
      label: c,
      reply: `ମୋର ସାମାଜିକ ଶ୍ରେଣୀ ${c} ଅଟେ।`,
    })),
    gender: [
      { label: "ମହିଳା", reply: "ମୁଁ ଜଣେ ମହିଳା।" },
      { label: "ପୁରୁଷ", reply: "ମୁଁ ଜଣେ ପୁରୁଷ।" },
    ],
    disability: [
      { label: "ନା", reply: "ମୁଁ ଦିବ୍ୟାଙ୍ଗ ନୁହେଁ।" },
      { label: "ହଁ", reply: "ହଁ, ମୋର ପ୍ରମାଣିତ ଦିବ୍ୟାଙ୍ଗତା ଅଛି।" },
    ],
  },
};
