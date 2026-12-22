import type { AppLanguage, ContentType, MasteryBand } from './catalog';

export const UI_LABELS = {
  en: {
    navDashboard: 'Dashboard',
    navSubjects: 'Subjects',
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
    languageLabel: 'Language',
  },
  te: {
    navDashboard: 'డాష్‌బోర్డ్',
    navSubjects: 'సబ్జెక్టులు',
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
    languageLabel: 'భాష',
  },
} as const;

export function getMasteryLabel(band: MasteryBand, lang: AppLanguage): string {
  return UI_LABELS[lang][band];
}

export const CONTENT_TYPE_LABELS: Record<ContentType, { en: string; te: string; desc: string }> = {
  notes: {
    en: 'Study Notes',
    te: 'స్టడీ నోట్స్',
    desc: 'Structured lecture-ready notes with headings and key takeaways.',
  },
  summary: {
    en: 'Quick Summary',
    te: 'సంక్షిప్త సారాంశం',
    desc: 'High-yield bullet recap for fast pre-class review.',
  },
  question_paper: {
    en: 'Question Paper',
    te: 'ప్రశ్నపత్రం',
    desc: 'Model exam with MCQs, short answers, long answers, and answer key.',
  },
  explanation: {
    en: 'Simple Explanation',
    te: 'సులభ వివరణ',
    desc: 'Beginner-friendly breakdown with analogies and worked examples.',
  },
  revision_sheet: {
    en: 'Revision Sheet',
    te: 'రివిజన్ షీట్',
    desc: 'Compact cheat sheet with core terms, rules, and Q&A recall pairs.',
  },
};
