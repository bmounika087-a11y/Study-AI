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

export type AppLanguage = 'en' | 'te';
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
