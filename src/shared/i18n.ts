import type { AppLanguage, ContentType, MasteryBand } from './catalog';

export const UI_LABELS: Record<
  AppLanguage,
  {
    navDashboard: string;
    navSubjects: string;
    navAssistant: string;
    navVisual: string;
    navQuiz: string;
    navFlashcards: string;
    navDocuments: string;
    navContent: string;
    navRoadmap: string;
    navAnalytics: string;
    navVoice: string;
    navTeacher: string;
    newQuiz: string;
    signOut: string;
    weak: string;
    average: string;
    strong: string;
    languageLabel: string;
  }
> = {
  en: {
    navDashboard: 'Dashboard',
    navSubjects: 'B.Tech & Subjects',
    navAssistant: 'AI Assistant',
    navVisual: 'Visual Lab',
    navQuiz: 'Practice & Quiz',
    navFlashcards: 'Flashcards',
    navDocuments: 'Upload Docs',
    navContent: 'Content Studio',
    navRoadmap: 'Roadmap',
    navAnalytics: 'Analytics & Plan',
    navVoice: 'Voice Studio',
    navTeacher: 'Teacher View',
    newQuiz: 'New Quiz',
    signOut: 'Sign out',
    weak: 'Weak',
    average: 'Average',
    strong: 'Strong',
    languageLabel: 'Subject Language',
  },
  te: {
    navDashboard: 'డాష్‌బోర్డ్',
    navSubjects: 'బి.టెక్ & సబ్జెక్టులు',
    navAssistant: 'AI సహాయకుడు',
    navVisual: 'విజువల్ ల్యాబ్',
    navQuiz: 'క్విజ్ & ప్రాక్టీస్',
    navFlashcards: 'ఫ్లాష్‌కార్డ్‌లు',
    navDocuments: 'డాక్యుమెంట్ అప్‌లోడ్',
    navContent: 'కంటెంట్ స్టూడియో',
    navRoadmap: 'రోడ్‌మ్యాప్',
    navAnalytics: 'విశ్లేషణ & ప్లాన్',
    navVoice: 'వాయిస్ స్టూడియో',
    navTeacher: 'టీచర్ వ్యూ',
    newQuiz: 'కొత్త క్విజ్',
    signOut: 'సైన్ అవుట్',
    weak: 'బలహీన అంశం',
    average: 'సగటు',
    strong: 'బలమైన అంశం',
    languageLabel: 'సబ్జెక్ట్ భాష',
  },
  hi: {
    navDashboard: 'डैशबोर्ड',
    navSubjects: 'बी.टेक और विषय',
    navAssistant: 'AI सहायक',
    navVisual: 'विज़ुअल लैब',
    navQuiz: 'क्विज़ और अभ्यास',
    navFlashcards: 'फ़्लैशकार्ड',
    navDocuments: 'दस्तावेज़ अपलोड',
    navContent: 'कंटेंट स्टूडियो',
    navRoadmap: 'रोडमैप',
    navAnalytics: 'विश्लेषण और योजना',
    navVoice: 'वॉइस स्टूडियो',
    navTeacher: 'शिक्षक दृश्य',
    newQuiz: 'नया क्विज़',
    signOut: 'साइन आउट',
    weak: 'कमज़ोर',
    average: 'औसत',
    strong: 'मज़बूत',
    languageLabel: 'विषय भाषा',
  },
  ta: {
    navDashboard: 'டாஷ்போர்டு',
    navSubjects: 'பி.டெக் & பாடங்கள்',
    navAssistant: 'AI உதவியாளர்',
    navVisual: 'காட்சி ஆய்வகம்',
    navQuiz: 'வினாடி வினா',
    navFlashcards: 'ஃபிளாஷ்கார்டுகள்',
    navDocuments: 'ஆவணப் பதிவேற்றம்',
    navContent: 'உள்ளடக்க ஸ்டுடியோ',
    navRoadmap: 'பாதை வரைபடம்',
    navAnalytics: 'பகுப்பாய்வு & திட்டம்',
    navVoice: 'குரல் ஸ்டுடியோ',
    navTeacher: 'ஆசிரியர் பார்வை',
    newQuiz: 'புதிய வினாடி வினா',
    signOut: 'வெளியேறு',
    weak: 'பலவீனம்',
    average: 'சராசரி',
    strong: 'வலிமை',
    languageLabel: 'பாட மொழி',
  },
};

export function getMasteryLabel(band: MasteryBand, lang: AppLanguage): string {
  return UI_LABELS[lang][band];
}

export const CONTENT_TYPE_LABELS: Record<
  ContentType,
  { en: string; te: string; hi: string; ta: string; desc: string }
> = {
  notes: {
    en: 'Study Notes',
    te: 'స్టడీ నోట్స్',
    hi: 'अध्ययन नोट्स',
    ta: 'படிப்புக் குறிப்புகள்',
    desc: 'Structured lecture-ready notes with headings and key takeaways.',
  },
  summary: {
    en: 'Quick Summary',
    te: 'సంక్షిప్త సారాంశం',
    hi: 'त्वरित सारांश',
    ta: 'விரைவு சுருக்கம்',
    desc: 'High-yield bullet recap for fast pre-class review.',
  },
  question_paper: {
    en: 'Question Paper',
    te: 'ప్రశ్నపత్రం',
    hi: 'प्रश्न पत्र',
    ta: 'வினாத்தாள்',
    desc: 'Model exam with MCQs, short answers, long answers, and answer key.',
  },
  explanation: {
    en: 'Simple Explanation',
    te: 'సులభ వివరణ',
    hi: 'सरल व्याख्या',
    ta: 'எளிய விளக்கம்',
    desc: 'Beginner-friendly breakdown with analogies and worked examples.',
  },
  revision_sheet: {
    en: 'Revision Sheet',
    te: 'రివిజన్ షీట్',
    hi: 'रिवीज़न शीट',
    ta: 'திருப்புதல் தாள்',
    desc: 'Compact cheat sheet with core terms, rules, and Q&A recall pairs.',
  },
};
