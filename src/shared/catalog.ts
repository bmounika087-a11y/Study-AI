export interface SubjectDefinition {
  id: string;
  name: string;
  shortName: string;
  description: string;
  topics: string[];
  imageUrl: string | null;
  gradientClass: string;
  accentColor: string;
  secondaryColor: string;
}

export const SUBJECTS: SubjectDefinition[] = [
  {
    id: 'mathematics',
    name: 'Mathematics',
    shortName: 'Math',
    description: 'Build intuition across calculus, linear algebra, probability, and proof techniques.',
    topics: ['Calculus', 'Linear Algebra', 'Probability & Statistics', 'Differential Equations'],
    imageUrl: '/src/assets/images/subject_math_visual_1797861920375.jpg',
    gradientClass: 'from-blue-600 to-indigo-700',
    accentColor: '#2563eb',
    secondaryColor: '#6d28d9',
  },
  {
    id: 'science',
    name: 'Science',
    shortName: 'Science',
    description: 'Explore molecular structure, biological systems, chemical reactions, and thermodynamics.',
    topics: ['Organic Chemistry', 'Cell Biology', 'Thermodynamics', 'Molecular Genetics'],
    imageUrl: '/src/assets/images/subject_science_visual_1797861920919.jpg',
    gradientClass: 'from-indigo-600 to-violet-700',
    accentColor: '#4f46e5',
    secondaryColor: '#7c3aed',
  },
  {
    id: 'computer-science',
    name: 'Computer Science',
    shortName: 'CS',
    description: 'Master algorithms, data structures, machine learning foundations, and system design.',
    topics: ['Algorithms & Complexity', 'Data Structures', 'Machine Learning', 'Database Systems'],
    imageUrl: '/src/assets/images/subject_cs_visual_1797861920328.jpg',
    gradientClass: 'from-blue-700 to-purple-700',
    accentColor: '#1d4ed8',
    secondaryColor: '#7e22ce',
  },
  {
    id: 'physics',
    name: 'Physics',
    shortName: 'Physics',
    description: 'Connect equations to reality through mechanics, electromagnetism, optics, and waves.',
    topics: ['Classical Mechanics', 'Electromagnetism', 'Waves & Optics', 'Quantum Basics'],
    imageUrl: null,
    gradientClass: 'from-sky-700 via-blue-700 to-indigo-800',
    accentColor: '#0284c7',
    secondaryColor: '#4338ca',
  },
  {
    id: 'history',
    name: 'World History',
    shortName: 'History',
    description: 'Analyze turning points, primary sources, economic shifts, and global civilizations.',
    topics: ['Scientific Revolution', 'Industrial Era', 'Modern Geopolitics', 'Renaissance Europe'],
    imageUrl: null,
    gradientClass: 'from-indigo-800 via-purple-800 to-slate-900',
    accentColor: '#4338ca',
    secondaryColor: '#6d28d9',
  },
  {
    id: 'literature',
    name: 'Literature & Writing',
    shortName: 'Literature',
    description: 'Strengthen close reading, rhetorical analysis, thesis structure, and essay craft.',
    topics: ['Rhetorical Analysis', 'Literary Devices', 'Analytical Essays', 'World Classics'],
    imageUrl: null,
    gradientClass: 'from-violet-700 via-purple-700 to-indigo-900',
    accentColor: '#7c3aed',
    secondaryColor: '#3730a3',
  },
];

export const HERO_IMAGE_URL = '/src/assets/images/studyai_hero_learning_1797861921005.jpg';
export const WELCOME_HERO_IMAGE_URL = '/src/assets/images/welcome_btech_ai_hero_1797956711270.jpg';
export const WELCOME_AI_CARD_URL = '/src/assets/images/welcome_ai_assistant_card_1797956714048.jpg';
export const QUIZ_TROPHY_IMAGE_URL = '/src/assets/images/quiz_trophy_achievement_1797956713068.jpg';
export const APP_WALLPAPER_URL = '/src/assets/images/studyai_ambient_wallpaper_1797957143771.jpg';

export type AppLanguage = 'en' | 'te' | 'hi' | 'ta';

export const LANGUAGE_OPTIONS: ReadonlyArray<{
  code: AppLanguage;
  label: string;
  nativeLabel: string;
  shortLabel: string;
  speechCode: string;
}> = [
  { code: 'en', label: 'English', nativeLabel: 'English', shortLabel: 'EN', speechCode: 'en-US' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', shortLabel: 'తెలుగు', speechCode: 'te-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', shortLabel: 'हिन्दी', speechCode: 'hi-IN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', shortLabel: 'தமிழ்', speechCode: 'ta-IN' },
];

export function getLanguageMeta(lang: AppLanguage) {
  return LANGUAGE_OPTIONS.find((item) => item.code === lang) ?? LANGUAGE_OPTIONS[0];
}

export type ScoreMoodKey = 'happy' | 'medium' | 'dull' | 'low';

export interface ScoreMoodInfo {
  key: ScoreMoodKey;
  emoji: string;
  label: string;
  summary: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  strokeColor: string;
  barClass: string;
}

export function getScoreMood(scorePercent: number): ScoreMoodInfo {
  const safe = Math.max(0, Math.min(100, Math.round(scorePercent)));
  if (safe >= 80) {
    return {
      key: 'happy',
      emoji: '😄',
      label: 'Happy · Excellent',
      summary: 'Strong score — keep this momentum going!',
      textClass: 'text-emerald-700',
      bgClass: 'bg-emerald-50',
      borderClass: 'border-emerald-200',
      strokeColor: '#10b981',
      barClass: 'bg-emerald-500',
    };
  }
  if (safe >= 60) {
    return {
      key: 'medium',
      emoji: '🙂',
      label: 'Medium · Good',
      summary: 'Solid progress — a little practice pushes this higher.',
      textClass: 'text-indigo-700',
      bgClass: 'bg-indigo-50',
      borderClass: 'border-indigo-200',
      strokeColor: '#4f46e5',
      barClass: 'bg-indigo-500',
    };
  }
  if (safe >= 40) {
    return {
      key: 'dull',
      emoji: '😐',
      label: 'Dull · Needs Focus',
      summary: 'Room to improve — try a visual walkthrough and flashcards.',
      textClass: 'text-amber-700',
      bgClass: 'bg-amber-50',
      borderClass: 'border-amber-200',
      strokeColor: '#f59e0b',
      barClass: 'bg-amber-500',
    };
  }
  return {
    key: 'low',
    emoji: '😟',
    label: 'Low · Unhappy',
    summary: 'Do not worry — start with simple step-by-step basics.',
    textClass: 'text-rose-700',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
    strokeColor: '#e11d48',
    barClass: 'bg-rose-500',
  };
}

export type QuizAchievementTier = 'high' | 'medium' | 'support';

export interface QuizAchievementInfo {
  tier: QuizAchievementTier;
  title: string;
  headline: string;
  message: string;
  badgeText: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  ringColor: string;
  celebrate: boolean;
}

export function getQuizAchievement(scorePercent: number): QuizAchievementInfo {
  const safe = Math.max(0, Math.min(100, Math.round(scorePercent)));
  if (safe >= 71) {
    return {
      tier: 'high',
      title: 'High Performance',
      headline: 'Excellent Work! Keep Shining!',
      message: 'Outstanding mastery on this assessment. Try advancing a difficulty tier or exploring the next semester module.',
      badgeText: 'Gold Trophy · 71–100%',
      textClass: 'text-amber-800',
      bgClass: 'bg-gradient-to-br from-amber-50 via-yellow-50/70 to-white',
      borderClass: 'border-amber-300',
      ringColor: '#d97706',
      celebrate: true,
    };
  }
  if (safe >= 50) {
    return {
      tier: 'medium',
      title: 'Medium Performance',
      headline: 'Good Progress! You Are Improving!',
      message: 'Solid understanding across core concepts. One quick flashcard pass and a visual recap will lift this into High Performance.',
      badgeText: 'Silver Star · 50–70%',
      textClass: 'text-indigo-700',
      bgClass: 'bg-gradient-to-br from-indigo-50/80 via-slate-50 to-white',
      borderClass: 'border-indigo-200',
      ringColor: '#4f46e5',
      celebrate: false,
    };
  }
  return {
    tier: 'support',
    title: 'Needs Improvement',
    headline: 'Every Expert Was Once a Beginner. Keep Learning!',
    message: 'Take your time with each concept—try a simple visual explanation first, then retry a friendly beginner drill whenever you feel ready.',
    badgeText: 'Supportive Growth · Below 50%',
    textClass: 'text-sky-800',
    bgClass: 'bg-gradient-to-br from-sky-50 via-blue-50/50 to-white',
    borderClass: 'border-sky-200',
    ringColor: '#0284c7',
    celebrate: false,
  };
}

export function getPerformanceMotivation(
  attempts: ReadonlyArray<{ subjectName: string; topic: string; scorePercent: number }>,
  activeSubjectName: string,
): string {
  if (attempts.length === 0) {
    return `Ready when you are! Start a quick ${activeSubjectName} quiz or flip a few flashcards to build your personal progress insight.`;
  }
  const bySubject = new Map<string, number[]>();
  attempts.forEach((a) => {
    const list = bySubject.get(a.subjectName) ?? [];
    list.push(a.scorePercent);
    bySubject.set(a.subjectName, list);
  });
  let bestSubject = activeSubjectName;
  let bestAvg = -1;
  bySubject.forEach((scores, name) => {
    const avg = Math.round(scores.reduce((s, n) => s + n, 0) / scores.length);
    if (avg > bestAvg) {
      bestAvg = avg;
      bestSubject = name;
    }
  });
  const latest = attempts[0];
  if (bestAvg >= 71) {
    return `You are doing well in ${bestSubject} (${bestAvg}% avg). Keep practicing to master the remaining topics!`;
  }
  if (bestAvg >= 50) {
    return `Steady progress in ${bestSubject} (${bestAvg}% avg). A short review on ${latest.topic} will boost your confidence even further.`;
  }
  return `Every study session builds momentum! Try reviewing ${latest.topic} visually first, then practice at your own pace.`;
}

export interface BtechBranch {
  id: 'cse' | 'aiml' | 'ds' | 'ece' | 'eee' | 'mech' | 'civil' | 'other';
  code: string;
  name: string;
  mappedSubjectId: string;
}

export interface BtechSubject {
  code: string;
  name: string;
  credits: number;
  mappedSubjectId: string;
  isCustom?: boolean;
}

export type CustomBtechSyllabusMap = Record<string, BtechSubject[]>;

export interface BtechSemesterMeta {
  year: 1 | 2 | 3 | 4;
  yearLabel: string;
  semester: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  semesterLabel: string;
}

export const BTECH_SECTIONS = ['A', 'B', 'C', 'D'] as const;
export type BtechSection = (typeof BTECH_SECTIONS)[number];

export const BTECH_BRANCHES: ReadonlyArray<BtechBranch> = [
  { id: 'cse', code: 'CSE', name: 'Computer Science & Engg.', mappedSubjectId: 'computer-science' },
  { id: 'aiml', code: 'AI & ML', name: 'Artificial Intelligence & ML', mappedSubjectId: 'computer-science' },
  { id: 'ds', code: 'DS', name: 'Data Science', mappedSubjectId: 'computer-science' },
  { id: 'ece', code: 'ECE', name: 'Electronics & Comm. Engg.', mappedSubjectId: 'physics' },
  { id: 'eee', code: 'EEE', name: 'Electrical & Electronics Engg.', mappedSubjectId: 'physics' },
  { id: 'mech', code: 'MECH', name: 'Mechanical Engineering', mappedSubjectId: 'physics' },
  { id: 'civil', code: 'CIVIL', name: 'Civil Engineering', mappedSubjectId: 'science' },
  { id: 'other', code: 'OTHER', name: 'Other Engineering Branch', mappedSubjectId: 'mathematics' },
];

export const BTECH_SEMESTERS: ReadonlyArray<BtechSemesterMeta> = [
  { year: 1, yearLabel: '1st Year', semester: 1, semesterLabel: 'Semester 1 (1-1)' },
  { year: 1, yearLabel: '1st Year', semester: 2, semesterLabel: 'Semester 2 (1-2)' },
  { year: 2, yearLabel: '2nd Year', semester: 3, semesterLabel: 'Semester 3 (2-1)' },
  { year: 2, yearLabel: '2nd Year', semester: 4, semesterLabel: 'Semester 4 (2-2)' },
  { year: 3, yearLabel: '3rd Year', semester: 5, semesterLabel: 'Semester 5 (3-1)' },
  { year: 3, yearLabel: '3rd Year', semester: 6, semesterLabel: 'Semester 6 (3-2)' },
  { year: 4, yearLabel: 'Final Year (4th)', semester: 7, semesterLabel: 'Semester 7 (4-1)' },
  { year: 4, yearLabel: 'Final Year (4th)', semester: 8, semesterLabel: 'Semester 8 (4-2)' },
];

const BTECH_COMMON_FIRST_YEAR: Record<1 | 2, BtechSubject[]> = {
  1: [
    { code: 'MA101', name: 'Matrices & Calculus', credits: 4, mappedSubjectId: 'mathematics' },
    { code: 'PH102', name: 'Applied Physics', credits: 4, mappedSubjectId: 'physics' },
    { code: 'CS103', name: 'Programming for Problem Solving (C)', credits: 3, mappedSubjectId: 'computer-science' },
    { code: 'ME104', name: 'Engineering Graphics & CAD', credits: 3, mappedSubjectId: 'physics' },
    { code: 'EN105', name: 'Communicative English', credits: 2, mappedSubjectId: 'literature' },
  ],
  2: [
    { code: 'MA201', name: 'Differential Equations & Vector Calculus', credits: 4, mappedSubjectId: 'mathematics' },
    { code: 'CH202', name: 'Engineering Chemistry', credits: 4, mappedSubjectId: 'science' },
    { code: 'CS203', name: 'Python Programming & Basics', credits: 3, mappedSubjectId: 'computer-science' },
    { code: 'EE204', name: 'Basic Electrical Engineering', credits: 3, mappedSubjectId: 'physics' },
    { code: 'ES205', name: 'Environmental Science', credits: 2, mappedSubjectId: 'science' },
  ],
};

const BTECH_BRANCH_SUBJECTS: Record<BtechBranch['id'], Record<3 | 4 | 5 | 6 | 7 | 8, BtechSubject[]>> = {
  cse: {
    3: [
      { code: 'CS301', name: 'Data Structures & Algorithms', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'CS302', name: 'Discrete Mathematics', credits: 3, mappedSubjectId: 'mathematics' },
      { code: 'CS303', name: 'Digital Logic Design', credits: 3, mappedSubjectId: 'physics' },
      { code: 'CS304', name: 'Object-Oriented Programming (Java)', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'CS305', name: 'Computer Organization', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    4: [
      { code: 'CS401', name: 'Operating Systems', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'CS402', name: 'Database Management Systems', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'CS403', name: 'Design & Analysis of Algorithms', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'CS404', name: 'Probability & Statistics', credits: 3, mappedSubjectId: 'mathematics' },
      { code: 'CS405', name: 'Software Engineering', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    5: [
      { code: 'CS501', name: 'Computer Networks', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'CS502', name: 'Formal Languages & Automata Theory', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'CS503', name: 'Web Technologies & Full-Stack', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'CS504', name: 'Artificial Intelligence', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'CS505', name: 'Machine Learning', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    6: [
      { code: 'CS601', name: 'Compiler Design', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'CS602', name: 'Cloud Computing', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'CS603', name: 'Cryptography & Network Security', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'CS604', name: 'Big Data Analytics', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'CS605', name: 'Distributed Systems', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    7: [
      { code: 'CS701', name: 'Deep Learning & Neural Networks', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'CS702', name: 'Internet of Things (IoT)', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'CS703', name: 'DevOps & Microservices', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'CS704', name: 'Natural Language Processing', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    8: [
      { code: 'CS801', name: 'System Design & Scalability', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'CS802', name: 'AI Ethics & Cyber Law', credits: 2, mappedSubjectId: 'history' },
      { code: 'CS803', name: 'Major Capstone Project', credits: 8, mappedSubjectId: 'computer-science' },
    ],
  },
  aiml: {
    3: [
      { code: 'AI301', name: 'Data Structures with Python', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'AI302', name: 'Linear Algebra for AI', credits: 4, mappedSubjectId: 'mathematics' },
      { code: 'AI303', name: 'Probability & Statistical Inference', credits: 3, mappedSubjectId: 'mathematics' },
      { code: 'AI304', name: 'Database Systems & SQL', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    4: [
      { code: 'AI401', name: 'Foundations of Machine Learning', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'AI402', name: 'Operating Systems', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'AI403', name: 'Data Visualization & Mining', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'AI404', name: 'Artificial Intelligence Search & Logic', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    5: [
      { code: 'AI501', name: 'Deep Learning', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'AI502', name: 'Computer Vision', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'AI503', name: 'Big Data & Spark', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'AI504', name: 'Optimization Techniques', credits: 3, mappedSubjectId: 'mathematics' },
    ],
    6: [
      { code: 'AI601', name: 'Natural Language Processing', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'AI602', name: 'Reinforcement Learning', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'AI603', name: 'MLOps & Model Deployment', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'AI604', name: 'Time Series Forecasting', credits: 3, mappedSubjectId: 'mathematics' },
    ],
    7: [
      { code: 'AI701', name: 'Generative AI & Transformers', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'AI702', name: 'Edge AI & Robotics', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'AI703', name: 'Explainable & Responsible AI', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    8: [
      { code: 'AI801', name: 'Applied Data Science Seminar', credits: 2, mappedSubjectId: 'computer-science' },
      { code: 'AI802', name: 'AI Research & Major Project', credits: 8, mappedSubjectId: 'computer-science' },
    ],
  },
  ece: {
    3: [
      { code: 'EC301', name: 'Electronic Devices & Circuits', credits: 4, mappedSubjectId: 'physics' },
      { code: 'EC302', name: 'Signals & Systems', credits: 4, mappedSubjectId: 'mathematics' },
      { code: 'EC303', name: 'Digital System Design', credits: 3, mappedSubjectId: 'physics' },
      { code: 'EC304', name: 'Network Analysis & Synthesis', credits: 3, mappedSubjectId: 'physics' },
    ],
    4: [
      { code: 'EC401', name: 'Analog & Digital Communications', credits: 4, mappedSubjectId: 'physics' },
      { code: 'EC402', name: 'Electromagnetic Waves', credits: 4, mappedSubjectId: 'physics' },
      { code: 'EC403', name: 'Linear IC Applications', credits: 3, mappedSubjectId: 'physics' },
      { code: 'EC404', name: 'Random Variables & Stochastic Processes', credits: 3, mappedSubjectId: 'mathematics' },
    ],
    5: [
      { code: 'EC501', name: 'Microprocessors & Microcontrollers', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'EC502', name: 'Digital Signal Processing', credits: 4, mappedSubjectId: 'mathematics' },
      { code: 'EC503', name: 'Antennas & Wave Propagation', credits: 3, mappedSubjectId: 'physics' },
      { code: 'EC504', name: 'Control Systems', credits: 3, mappedSubjectId: 'mathematics' },
    ],
    6: [
      { code: 'EC601', name: 'VLSI Design', credits: 4, mappedSubjectId: 'physics' },
      { code: 'EC602', name: 'Embedded Systems', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'EC603', name: 'Microwave Engineering', credits: 3, mappedSubjectId: 'physics' },
      { code: 'EC604', name: 'Computer Networks', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    7: [
      { code: 'EC701', name: 'Wireless & 5G Communications', credits: 4, mappedSubjectId: 'physics' },
      { code: 'EC702', name: 'Optical Fiber Communications', credits: 3, mappedSubjectId: 'physics' },
      { code: 'EC703', name: 'Image Processing & Vision', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    8: [
      { code: 'EC801', name: 'Satellite & Radar Systems', credits: 3, mappedSubjectId: 'physics' },
      { code: 'EC802', name: 'Final Year Major Project', credits: 8, mappedSubjectId: 'physics' },
    ],
  },
  eee: {
    3: [
      { code: 'EE301', name: 'Electrical Circuit Analysis', credits: 4, mappedSubjectId: 'physics' },
      { code: 'EE302', name: 'Electrical Machines I', credits: 4, mappedSubjectId: 'physics' },
      { code: 'EE303', name: 'Electromagnetic Fields', credits: 3, mappedSubjectId: 'physics' },
      { code: 'EE304', name: 'Analog Electronics', credits: 3, mappedSubjectId: 'physics' },
    ],
    4: [
      { code: 'EE401', name: 'Electrical Machines II', credits: 4, mappedSubjectId: 'physics' },
      { code: 'EE402', name: 'Power Systems I', credits: 4, mappedSubjectId: 'physics' },
      { code: 'EE403', name: 'Control Systems', credits: 3, mappedSubjectId: 'mathematics' },
      { code: 'EE404', name: 'Electrical Measurements', credits: 3, mappedSubjectId: 'physics' },
    ],
    5: [
      { code: 'EE501', name: 'Power Electronics', credits: 4, mappedSubjectId: 'physics' },
      { code: 'EE502', name: 'Power Systems II', credits: 4, mappedSubjectId: 'physics' },
      { code: 'EE503', name: 'Microcontrollers & PLC', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'EE504', name: 'Signals & Systems', credits: 3, mappedSubjectId: 'mathematics' },
    ],
    6: [
      { code: 'EE601', name: 'Power System Protection', credits: 4, mappedSubjectId: 'physics' },
      { code: 'EE602', name: 'Electric Drives', credits: 3, mappedSubjectId: 'physics' },
      { code: 'EE603', name: 'Renewable Energy Systems', credits: 3, mappedSubjectId: 'science' },
      { code: 'EE604', name: 'High Voltage Engineering', credits: 3, mappedSubjectId: 'physics' },
    ],
    7: [
      { code: 'EE701', name: 'Smart Grids & FACTS', credits: 4, mappedSubjectId: 'physics' },
      { code: 'EE702', name: 'Electric Vehicles & Battery Tech', credits: 3, mappedSubjectId: 'science' },
      { code: 'EE703', name: 'Digital Power Control', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    8: [
      { code: 'EE801', name: 'Power Quality & Energy Audit', credits: 3, mappedSubjectId: 'physics' },
      { code: 'EE802', name: 'Final Year Major Project', credits: 8, mappedSubjectId: 'physics' },
    ],
  },
  mech: {
    3: [
      { code: 'ME301', name: 'Engineering Thermodynamics', credits: 4, mappedSubjectId: 'science' },
      { code: 'ME302', name: 'Strength of Materials', credits: 4, mappedSubjectId: 'physics' },
      { code: 'ME303', name: 'Material Science & Metallurgy', credits: 3, mappedSubjectId: 'science' },
      { code: 'ME304', name: 'Production Technology', credits: 3, mappedSubjectId: 'physics' },
    ],
    4: [
      { code: 'ME401', name: 'Kinematics of Machinery', credits: 4, mappedSubjectId: 'physics' },
      { code: 'ME402', name: 'Fluid Mechanics & Hydraulic Machines', credits: 4, mappedSubjectId: 'physics' },
      { code: 'ME403', name: 'Thermal Engineering I', credits: 3, mappedSubjectId: 'science' },
      { code: 'ME404', name: 'Machine Drawing', credits: 3, mappedSubjectId: 'physics' },
    ],
    5: [
      { code: 'ME501', name: 'Dynamics of Machinery', credits: 4, mappedSubjectId: 'physics' },
      { code: 'ME502', name: 'Design of Machine Members', credits: 4, mappedSubjectId: 'physics' },
      { code: 'ME503', name: 'Heat Transfer', credits: 3, mappedSubjectId: 'science' },
      { code: 'ME504', name: 'Metrology & Machine Tools', credits: 3, mappedSubjectId: 'physics' },
    ],
    6: [
      { code: 'ME601', name: 'CAD / CAM & CNC', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'ME602', name: 'Finite Element Methods', credits: 3, mappedSubjectId: 'mathematics' },
      { code: 'ME603', name: 'Refrigeration & Air Conditioning', credits: 3, mappedSubjectId: 'science' },
      { code: 'ME604', name: 'Industrial Management', credits: 3, mappedSubjectId: 'history' },
    ],
    7: [
      { code: 'ME701', name: 'Robotics & Automation', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'ME702', name: 'Automobile Engineering', credits: 3, mappedSubjectId: 'physics' },
      { code: 'ME703', name: 'Additive Manufacturing (3D Printing)', credits: 3, mappedSubjectId: 'physics' },
    ],
    8: [
      { code: 'ME801', name: 'Operations Research', credits: 3, mappedSubjectId: 'mathematics' },
      { code: 'ME802', name: 'Final Year Major Project', credits: 8, mappedSubjectId: 'physics' },
    ],
  },
  civil: {
    3: [
      { code: 'CE301', name: 'Surveying & Geomatics', credits: 4, mappedSubjectId: 'mathematics' },
      { code: 'CE302', name: 'Strength of Materials I', credits: 4, mappedSubjectId: 'physics' },
      { code: 'CE303', name: 'Building Materials & Construction', credits: 3, mappedSubjectId: 'science' },
      { code: 'CE304', name: 'Engineering Geology', credits: 3, mappedSubjectId: 'science' },
    ],
    4: [
      { code: 'CE401', name: 'Structural Analysis I', credits: 4, mappedSubjectId: 'physics' },
      { code: 'CE402', name: 'Hydraulics & Hydraulic Machinery', credits: 4, mappedSubjectId: 'physics' },
      { code: 'CE403', name: 'Concrete Technology', credits: 3, mappedSubjectId: 'science' },
      { code: 'CE404', name: 'Probability & Statistics', credits: 3, mappedSubjectId: 'mathematics' },
    ],
    5: [
      { code: 'CE501', name: 'Design of Reinforced Concrete Structures', credits: 4, mappedSubjectId: 'physics' },
      { code: 'CE502', name: 'Geotechnical Engineering', credits: 4, mappedSubjectId: 'science' },
      { code: 'CE503', name: 'Hydrology & Water Resources', credits: 3, mappedSubjectId: 'science' },
      { code: 'CE504', name: 'Transportation Engineering', credits: 3, mappedSubjectId: 'physics' },
    ],
    6: [
      { code: 'CE601', name: 'Design of Steel Structures', credits: 4, mappedSubjectId: 'physics' },
      { code: 'CE602', name: 'Environmental Engineering', credits: 3, mappedSubjectId: 'science' },
      { code: 'CE603', name: 'Foundation Engineering', credits: 3, mappedSubjectId: 'science' },
      { code: 'CE604', name: 'Estimation & Costing', credits: 3, mappedSubjectId: 'mathematics' },
    ],
    7: [
      { code: 'CE701', name: 'Remote Sensing & GIS', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'CE702', name: 'Prestressed Concrete', credits: 3, mappedSubjectId: 'physics' },
      { code: 'CE703', name: 'Construction Project Management', credits: 3, mappedSubjectId: 'history' },
    ],
    8: [
      { code: 'CE801', name: 'Earthquake Resistant Design', credits: 3, mappedSubjectId: 'physics' },
      { code: 'CE802', name: 'Final Year Major Project', credits: 8, mappedSubjectId: 'science' },
    ],
  },
  ds: {
    3: [
      { code: 'DS301', name: 'Data Structures & Algorithms', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'DS302', name: 'Probability & Statistics for Data Science', credits: 4, mappedSubjectId: 'mathematics' },
      { code: 'DS303', name: 'Database Management Systems', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'DS304', name: 'Python for Data Analysis', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    4: [
      { code: 'DS401', name: 'Exploratory Data Analysis & Visualization', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'DS402', name: 'Linear Algebra & Matrix Methods', credits: 3, mappedSubjectId: 'mathematics' },
      { code: 'DS403', name: 'Data Warehousing & Mining', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'DS404', name: 'Operating Systems', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    5: [
      { code: 'DS501', name: 'Statistical Machine Learning', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'DS502', name: 'Big Data Processing (Hadoop & Spark)', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'DS503', name: 'Time Series & Forecasting', credits: 3, mappedSubjectId: 'mathematics' },
      { code: 'DS504', name: 'NoSQL & Distributed Databases', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    6: [
      { code: 'DS601', name: 'Deep Learning for Data Science', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'DS602', name: 'Natural Language Analytics', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'DS603', name: 'Cloud Data Engineering', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'DS604', name: 'Business Intelligence & Dashboards', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    7: [
      { code: 'DS701', name: 'Applied Generative AI & LLMs', credits: 4, mappedSubjectId: 'computer-science' },
      { code: 'DS702', name: 'Data Governance, Privacy & Ethics', credits: 3, mappedSubjectId: 'history' },
      { code: 'DS703', name: 'Recommender Systems', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    8: [
      { code: 'DS801', name: 'Decision Analytics Seminar', credits: 2, mappedSubjectId: 'mathematics' },
      { code: 'DS802', name: 'Data Science Capstone Project', credits: 8, mappedSubjectId: 'computer-science' },
    ],
  },
  other: {
    3: [
      { code: 'GE301', name: 'Engineering Mathematics III', credits: 4, mappedSubjectId: 'mathematics' },
      { code: 'GE302', name: 'Core Branch Foundation I', credits: 4, mappedSubjectId: 'science' },
      { code: 'GE303', name: 'Measurement & Instrumentation', credits: 3, mappedSubjectId: 'physics' },
      { code: 'GE304', name: 'Technical Communication', credits: 2, mappedSubjectId: 'literature' },
    ],
    4: [
      { code: 'GE401', name: 'Numerical Methods & Statistics', credits: 4, mappedSubjectId: 'mathematics' },
      { code: 'GE402', name: 'Core Branch Foundation II', credits: 4, mappedSubjectId: 'physics' },
      { code: 'GE403', name: 'Material & Process Fundamentals', credits: 3, mappedSubjectId: 'science' },
      { code: 'GE404', name: 'Programming & Simulation Tools', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    5: [
      { code: 'GE501', name: 'Systems & Control Basics', credits: 4, mappedSubjectId: 'mathematics' },
      { code: 'GE502', name: 'Applied Design & Analysis', credits: 4, mappedSubjectId: 'physics' },
      { code: 'GE503', name: 'Core Elective I', credits: 3, mappedSubjectId: 'science' },
      { code: 'GE504', name: 'Engineering Economics', credits: 3, mappedSubjectId: 'history' },
    ],
    6: [
      { code: 'GE601', name: 'Optimization & Operations', credits: 4, mappedSubjectId: 'mathematics' },
      { code: 'GE602', name: 'Core Elective II', credits: 3, mappedSubjectId: 'science' },
      { code: 'GE603', name: 'Sustainability & Green Tech', credits: 3, mappedSubjectId: 'science' },
      { code: 'GE604', name: 'Data Analytics for Engineers', credits: 3, mappedSubjectId: 'computer-science' },
    ],
    7: [
      { code: 'GE701', name: 'Advanced Seminar & Research', credits: 3, mappedSubjectId: 'literature' },
      { code: 'GE702', name: 'Open Elective / Interdisciplinary', credits: 3, mappedSubjectId: 'computer-science' },
      { code: 'GE703', name: 'Project Management', credits: 3, mappedSubjectId: 'history' },
    ],
    8: [
      { code: 'GE801', name: 'Professional Ethics & Law', credits: 2, mappedSubjectId: 'history' },
      { code: 'GE802', name: 'Final Year Major Project', credits: 8, mappedSubjectId: 'physics' },
    ],
  },
};

export function getSyllabusStorageKey(
  branchId: BtechBranch['id'],
  semester: BtechSemesterMeta['semester'],
): string {
  return `${branchId}::sem-${semester}`;
}

export function getBtechSubjects(
  branchId: BtechBranch['id'],
  semester: BtechSemesterMeta['semester'],
  customMap?: CustomBtechSyllabusMap,
): BtechSubject[] {
  const key = getSyllabusStorageKey(branchId, semester);
  if (customMap && Array.isArray(customMap[key])) {
    return customMap[key];
  }
  if (semester === 1 || semester === 2) {
    return BTECH_COMMON_FIRST_YEAR[semester];
  }
  return BTECH_BRANCH_SUBJECTS[branchId][semester];
}

export interface BtechClassPreference {
  branchId: BtechBranch['id'];
  year: 1 | 2 | 3 | 4;
  semester: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  section: BtechSection;
}

export const DEFAULT_BTECH_CLASS: BtechClassPreference = {
  branchId: 'cse',
  year: 1,
  semester: 1,
  section: 'A',
};
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type StudyPlanPriority = 'high' | 'medium' | 'low';
export type StudyPlanStatus = 'pending' | 'in_progress' | 'completed';
export type TeachingStyle = 'simple' | 'step_by_step' | 'examples';
export type ContentType =
  | 'notes'
  | 'summary'
  | 'question_paper'
  | 'explanation'
  | 'revision_sheet';
export type MasteryBand = 'weak' | 'average' | 'strong';

export const TEACHER_BOOTSTRAP_EMAIL = 'bmounika087@gmail.com';

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  conceptTag: string;
}

export interface GeneratedQuiz {
  title: string;
  subjectId: string;
  subjectName: string;
  topic: string;
  difficulty: DifficultyLevel;
  questions: QuizQuestion[];
}

export interface QuizEvaluationResult {
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  aiFeedback: string;
  strengths: string[];
  weaknesses: string[];
  questionNotes: Array<{
    id: string;
    isCorrect: boolean;
    selectedIndex: number;
    correctIndex: number;
    coachingNote: string;
  }>;
}

export interface GeneratedRecommendation {
  title: string;
  focusArea: string;
  summary: string;
  priority: StudyPlanPriority;
  estimatedMinutes: number;
  actionSteps: string[];
}

export interface VisualDiagramNode {
  id: string;
  step: number;
  title: string;
  shortLabel: string;
  description: string;
  example: string;
}

export interface GeneratedVisualLesson {
  title: string;
  subjectId: string;
  topic: string;
  language: AppLanguage;
  simpleExplanation: string;
  analogy: string;
  keyFormulaOrRule?: string;
  workedExample: string;
  nodes: VisualDiagramNode[];
  checkQuestion?: string;
  checkAnswer?: string;
}

export interface GeneratedContentResult {
  title: string;
  subjectId: string;
  subjectName: string;
  contentType: ContentType;
  topic: string;
  difficulty: DifficultyLevel;
  language: AppLanguage;
  body: string;
}

export interface GeneratedRoadmapPhase {
  phaseNumber: number;
  title: string;
  objective: string;
  focusTopics: string[];
  tasks: string[];
  estimatedHours: number;
  targetMastery: number;
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  hint: string;
}

export interface GeneratedFlashcardDeck {
  title: string;
  subjectId: string;
  subjectName: string;
  topic: string;
  language: AppLanguage;
  cards: FlashcardItem[];
}

export type DocumentAnalysisMode =
  | 'summary'
  | 'notes'
  | 'questions'
  | 'explain'
  | 'roadmap';

export interface DocumentAnalysisResult {
  title: string;
  mode: DocumentAnalysisMode;
  language: AppLanguage;
  output: string;
  phases?: GeneratedRoadmapPhase[];
}

export interface TopicMasteryRow {
  topic: string;
  subjectId: string;
  subjectName: string;
  avgScore: number;
  attempts: number;
  lastScore: number;
  band: MasteryBand;
}

export function getSubjectById(subjectId: string): SubjectDefinition {
  return SUBJECTS.find((s) => s.id === subjectId) ?? SUBJECTS[0];
}

export function classifyMastery(scorePercent: number): MasteryBand {
  if (scorePercent < 60) return 'weak';
  if (scorePercent < 80) return 'average';
  return 'strong';
}

export function computeTopicMastery(
  attempts: Array<{
    subjectId: string;
    subjectName: string;
    topic: string;
    scorePercent: number;
    weaknesses?: string[];
    strengths?: string[];
  }>,
): TopicMasteryRow[] {
  const map = new Map<
    string,
    {
      topic: string;
      subjectId: string;
      subjectName: string;
      scores: number[];
    }
  >();

  attempts.forEach((a) => {
    const key = `${a.subjectId}::${a.topic.trim().toLowerCase()}`;
    const existing = map.get(key) ?? {
      topic: a.topic.trim(),
      subjectId: a.subjectId,
      subjectName: a.subjectName,
      scores: [],
    };
    existing.scores.push(a.scorePercent);
    map.set(key, existing);
  });

  return Array.from(map.values())
    .map((entry) => {
      const avgScore = Math.round(
        entry.scores.reduce((s, v) => s + v, 0) / entry.scores.length,
      );
      return {
        topic: entry.topic,
        subjectId: entry.subjectId,
        subjectName: entry.subjectName,
        avgScore,
        attempts: entry.scores.length,
        lastScore: entry.scores[0],
        band: classifyMastery(avgScore),
      };
    })
    .sort((a, b) => a.avgScore - b.avgScore);
}

export const MAX_TUTOR_HISTORY_MESSAGES = 12;
export const MAX_TUTOR_HISTORY_CONTENT_LENGTH = 6000;

export interface TutorHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export function sanitizeTutorHistory(
  turns: TutorHistoryTurn[],
  maxTurns: number = MAX_TUTOR_HISTORY_MESSAGES,
  maxContentLength: number = MAX_TUTOR_HISTORY_CONTENT_LENGTH,
): TutorHistoryTurn[] {
  const safeMaxTurns = Math.max(0, Math.min(maxTurns, MAX_TUTOR_HISTORY_MESSAGES));
  const safeMaxLen = Math.max(100, Math.min(maxContentLength, MAX_TUTOR_HISTORY_CONTENT_LENGTH));
  if (safeMaxTurns === 0 || !Array.isArray(turns)) return [];

  return turns
    .map((turn) => ({
      role: turn.role,
      content: typeof turn.content === 'string' ? turn.content.trim() : '',
    }))
    .filter((turn) => turn.content.length > 0)
    .slice(-safeMaxTurns)
    .map((turn) => {
      const cleaned = turn.content;
      if (cleaned.length <= safeMaxLen) {
        return { role: turn.role, content: cleaned };
      }
      // Keep both the opening framing and the trailing conclusion/question of long messages.
      const marker = '\n…\n';
      const remaining = safeMaxLen - marker.length;
      const headLen = Math.floor(remaining * 0.4);
      const tailLen = remaining - headLen;
      const truncated = `${cleaned.slice(0, headLen).trimEnd()}${marker}${cleaned.slice(cleaned.length - tailLen).trimStart()}`;
      return {
        role: turn.role,
        content: truncated.slice(0, safeMaxLen),
      };
    });
}
