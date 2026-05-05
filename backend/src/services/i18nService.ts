/**
 * i18nService.ts — Localized error/success messages for backend responses.
 * Called with a language code from the Accept-Language header.
 */

type LangCode = 'en' | 'hi' | 'kn' | 'te' | 'bn' | 'mr';

const messages: Record<string, Record<LangCode, string>> = {
  'auth.emailRequired': {
    en: 'Email and password are required',
    hi: 'ईमेल और पासवर्ड आवश्यक हैं',
    kn: 'ಇಮೇಲ್ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಅಗತ್ಯ',
    te: 'ఇమెయిల్ మరియు పాస్‌వర్డ్ అవసరం',
    bn: 'ইমেইল এবং পাসওয়ার্ড আবশ্যক',
    mr: 'ईमेल आणि पासवर्ड आवश्यक आहे',
  },
  'auth.invalidCredentials': {
    en: 'Invalid email or password',
    hi: 'ईमेल या पासवर्ड गलत है',
    kn: 'ತಪ್ಪಾದ ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್',
    te: 'చెల్లని ఇమెయిల్ లేదా పాస్‌వర్డ్',
    bn: 'ভুল ইমেইল বা পাসওয়ার্ড',
    mr: 'चुकीचा ईमेल किंवा पासवर्ड',
  },
  'auth.emailExists': {
    en: 'Email already registered',
    hi: 'ईमेल पहले से पंजीकृत है',
    kn: 'ಇಮೇಲ್ ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಲಾಗಿದೆ',
    te: 'ఇమెయిల్ ఇప్పటికే నమోదు అయింది',
    bn: 'ইমেইল ইতিমধ্যে নিবন্ধিত',
    mr: 'ईमेल आधीच नोंदणी केलेला आहे',
  },
  'auth.registerSuccess': {
    en: 'Registration successful',
    hi: 'पंजीकरण सफल रहा',
    kn: 'ನೋಂದಣಿ ಯಶಸ್ವಿಯಾಗಿದೆ',
    te: 'నమోదు విజయవంతమైంది',
    bn: 'নিবন্ধন সফল হয়েছে',
    mr: 'नोंदणी यशस्वी झाली',
  },
  'auth.loginSuccess': {
    en: 'Login successful',
    hi: 'लॉगिन सफल रहा',
    kn: 'ಲಾಗಿನ್ ಯಶಸ್ವಿಯಾಗಿದೆ',
    te: 'లాగిన్ విజయవంతమైంది',
    bn: 'লগইন সফল হয়েছে',
    mr: 'लॉगिन यशस्वी झाले',
  },
  'auth.nameRequired': {
    en: 'Name, email, and password are required',
    hi: 'नाम, ईमेल और पासवर्ड आवश्यक हैं',
    kn: 'ಹೆಸರು, ಇಮೇಲ್ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಅಗತ್ಯ',
    te: 'పేరు, ఇమెయిల్ మరియు పాస్‌వర్డ్ అవసరం',
    bn: 'নাম, ইমেইল এবং পাসওয়ার্ড আবশ্যক',
    mr: 'नाव, ईमेल आणि पासवर्ड आवश्यक आहे',
  },
  'auth.tokenRequired': {
    en: 'Refresh token required',
    hi: 'रिफ्रेश टोकन आवश्यक है',
    kn: 'ರಿಫ್ರೆಶ್ ಟೋಕನ್ ಅಗತ್ಯ',
    te: 'రిఫ్రెష్ టోకెన్ అవసరం',
    bn: 'রিফ্রেশ টোকেন প্রয়োজন',
    mr: 'रिफ्रेश टोकन आवश्यक आहे',
  },
  'video.notFound': {
    en: 'Video not found',
    hi: 'वीडियो नहीं मिला',
    kn: 'ವೀಡಿಯೊ ಕಂಡುಬಂದಿಲ್ಲ',
    te: 'వీడియో కనుగొనబడలేదు',
    bn: 'ভিডিও পাওয়া যায়নি',
    mr: 'व्हिडिओ सापडला नाही',
  },
  'assignment.alreadySubmitted': {
    en: 'You have already submitted this assignment',
    hi: 'आप पहले ही यह असाइनमेंट जमा कर चुके हैं',
    kn: 'ನೀವು ಈಗಾಗಲೇ ಈ ಅಸೈನ್‌ಮೆಂಟ್ ಸಲ್ಲಿಸಿದ್ದೀರಿ',
    te: 'మీరు ఈ అసైన్‌మెంట్‌ని ఇప్పటికే సమర్పించారు',
    bn: 'আপনি ইতিমধ্যে এই অ্যাসাইনমেন্ট জমা দিয়েছেন',
    mr: 'तुम्ही हे असाइनमेंट आधीच सादर केले आहे',
  },
  'ai.questionRequired': {
    en: 'Question is required',
    hi: 'प्रश्न आवश्यक है',
    kn: 'ಪ್ರಶ್ನೆ ಅಗತ್ಯ',
    te: 'ప్రశ్న అవసరం',
    bn: 'প্রশ্ন আবশ্যক',
    mr: 'प्रश्न आवश्यक आहे',
  },
  'general.serverError': {
    en: 'An unexpected error occurred. Please try again.',
    hi: 'एक अप्रत्याशित त्रुटि हुई। कृपया पुनः प्रयास करें।',
    kn: 'ಅನಿರೀಕ್ಷಿತ ದೋಷ ಸಂಭವಿಸಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    te: 'అనుకోని లోపం సంభవించింది. దయచేసి మళ్ళీ ప్రయత్నించండి.',
    bn: 'একটি অপ্রত্যাশিত ত্রুটি ঘটেছে। আবার চেষ্টা করুন।',
    mr: 'अनपेक्षित त्रुटी आली. पुन्हा प्रयत्न करा.',
  },
};

const SUPPORTED_LANGS: LangCode[] = ['en', 'hi', 'kn', 'te', 'bn', 'mr'];

function normalizeLang(raw?: string): LangCode {
  if (!raw) return 'en';
  const base = raw.split(/[-_]/)[0].toLowerCase() as LangCode;
  return SUPPORTED_LANGS.includes(base) ? base : 'en';
}

export function getLocalizedMessage(key: string, rawLang?: string): string {
  const lang = normalizeLang(rawLang);
  const entry = messages[key];
  if (!entry) return key;
  return entry[lang] ?? entry['en'] ?? key;
}
