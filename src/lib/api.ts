import { auth } from './firebase';
import type {
  AppLanguage,
  ContentType,
  DifficultyLevel,
  DocumentAnalysisMode,
  DocumentAnalysisResult,
  GeneratedContentResult,
  GeneratedFlashcardDeck,
  GeneratedQuiz,
  GeneratedRecommendation,
  GeneratedRoadmapPhase,
  GeneratedVisualLesson,
  MasteryBand,
  QuizEvaluationResult,
  QuizQuestion,
  TeachingStyle,
  TopicMasteryRow,
} from '../shared/catalog';
import { sanitizeTutorHistory } from '../shared/catalog';

export interface BackendHealthResponse {
  ok: boolean;
  service: string;
  authConfigured: boolean;
  aiConfigured: boolean;
}

export interface SubjectCatalogItem {
  id: string;
  name: string;
  shortName: string;
  description: string;
  topics: string[];
}

export interface AuthUserResponse {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  isTeacher: boolean;
  role: 'student' | 'teacher';
}

export interface StudentProfileTemplate {
  uid: string;
  displayName: string;
  email: string;
  selectedSubjectId: string;
  learningGoal: string;
  preferredLanguage: AppLanguage;
  streakDays: number;
  totalStudyMinutes: number;
}

export interface ProgressSummaryResponse {
  totalQuizzes: number;
  averageScore: number;
  bestScore: number;
  examReadiness: { score: number; label: string } | null;
  counts: { weak: number; average: number; strong: number };
  topicMastery: TopicMasteryRow[];
  weakTopics: TopicMasteryRow[];
}

export interface ValidatedDocumentRecord {
  ownerId: string;
  subjectId: string;
  subjectName: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  mode: DocumentAnalysisMode;
  title: string;
  output: string;
  language: AppLanguage;
}

async function authGet<T>(endpoint: string): Promise<T> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to continue.');
  }
  const token = await user.getIdToken();

  const response = await fetch(endpoint, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const payload = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(payload.error || 'Something went wrong. Please try again.');
  }
  return payload;
}

export async function checkBackendHealth(): Promise<BackendHealthResponse> {
  const response = await fetch('/api/health');
  const payload = (await response.json().catch(() => ({}))) as { error?: string } & BackendHealthResponse;
  if (!response.ok) {
    throw new Error(payload.error || 'Health check failed.');
  }
  return payload;
}

export async function fetchSubjectsCatalog(): Promise<{ subjects: SubjectCatalogItem[] }> {
  const response = await fetch('/api/subjects');
  const payload = (await response.json().catch(() => ({}))) as { error?: string; subjects: SubjectCatalogItem[] };
  if (!response.ok) {
    throw new Error(payload.error || 'Could not load subjects.');
  }
  return payload;
}

export async function fetchCurrentUser(): Promise<AuthUserResponse> {
  return authGet('/api/auth/me');
}

async function authPost<T>(endpoint: string, body: unknown): Promise<T> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to continue.');
  }
  const token = await user.getIdToken();

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(payload.error || 'Something went wrong. Please try again.');
  }
  return payload;
}

export async function askTutor(input: {
  subjectId: string;
  topic?: string;
  learningGoal?: string;
  language?: AppLanguage;
  teachingStyle?: TeachingStyle;
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<{ reply: string }> {
  return authPost('/api/tutor', {
    ...input,
    history: sanitizeTutorHistory(input.history),
  });
}

export async function generateQuiz(input: {
  subjectId: string;
  topic: string;
  difficulty: DifficultyLevel;
  questionCount: number;
  language?: AppLanguage;
  practiceMode?: 'standard' | 'weak_topic_boost';
}): Promise<GeneratedQuiz> {
  return authPost('/api/quiz/generate', input);
}

export async function assessQuiz(input: {
  subjectId: string;
  topic: string;
  difficulty: DifficultyLevel;
  language?: AppLanguage;
  questions: QuizQuestion[];
  selectedAnswers: number[];
}): Promise<QuizEvaluationResult> {
  return authPost('/api/quiz/assess', input);
}

export async function fetchStudyRecommendations(input: {
  subjectId: string;
  learningGoal?: string;
  language?: AppLanguage;
  attempts: Array<{
    subjectName: string;
    topic: string;
    difficulty: string;
    scorePercent: number;
    weaknesses: string[];
    strengths: string[];
  }>;
}): Promise<{ overallInsight: string; recommendations: GeneratedRecommendation[] }> {
  return authPost('/api/recommendations', input);
}

export async function generateVisualLesson(input: {
  subjectId: string;
  topic: string;
  language: AppLanguage;
}): Promise<GeneratedVisualLesson> {
  return authPost('/api/visual-lesson', input);
}

export async function generateStudyContent(input: {
  subjectId: string;
  topic: string;
  contentType: ContentType;
  difficulty: DifficultyLevel;
  language: AppLanguage;
}): Promise<GeneratedContentResult> {
  return authPost('/api/content/generate', input);
}

export async function generateLearningRoadmap(input: {
  subjectId: string;
  learningGoal?: string;
  language: AppLanguage;
  topicStats: Array<{
    topic: string;
    avgScore: number;
    band: MasteryBand;
  }>;
}): Promise<{ phases: GeneratedRoadmapPhase[] }> {
  return authPost('/api/roadmap/generate', input);
}

export async function transcribeVoice(input: {
  audioBase64: string;
  mimeType: string;
  language?: AppLanguage;
}): Promise<{ transcript: string }> {
  return authPost('/api/voice/transcribe', input);
}

export async function synthesizeVoice(input: {
  text: string;
  voice?: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
  language?: AppLanguage;
}): Promise<{ audioBase64: string; mimeType: string }> {
  return authPost('/api/voice/speak', input);
}

export async function generateFlashcards(input: {
  subjectId: string;
  topic: string;
  count: number;
  language: AppLanguage;
  mode?: 'standard' | 'weak_topic';
}): Promise<GeneratedFlashcardDeck> {
  return authPost('/api/flashcards', input);
}

export async function analyzeDocument(input: {
  subjectId: string;
  fileName: string;
  mimeType: string;
  fileBase64?: string;
  textContent?: string;
  mode: DocumentAnalysisMode;
  question?: string;
  language: AppLanguage;
}): Promise<DocumentAnalysisResult> {
  return authPost('/api/documents/analyze', input);
}

export async function verifyAuthSession(): Promise<{
  authenticated: boolean;
  user: {
    uid: string;
    email: string;
    emailVerified: boolean;
    displayName: string;
    role: 'student' | 'teacher';
    isTeacher: boolean;
  };
  verifiedAt: string;
}> {
  return authPost('/api/auth/login', {});
}

export async function registerStudentSession(input: {
  displayName?: string;
  selectedSubjectId?: string;
  learningGoal?: string;
  preferredLanguage?: AppLanguage;
}): Promise<{
  registered: boolean;
  profileTemplate: StudentProfileTemplate;
  role: 'student' | 'teacher';
  isTeacher: boolean;
}> {
  return authPost('/api/auth/register', input);
}

export async function fetchProgressSummary(input: {
  attempts: Array<{
    subjectId: string;
    subjectName: string;
    topic: string;
    scorePercent: number;
  }>;
  totalPlans?: number;
  completedPlans?: number;
}): Promise<ProgressSummaryResponse> {
  return authPost('/api/progress/summary', input);
}

export async function validateDocumentRecord(input: {
  subjectId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  mode: DocumentAnalysisMode;
  title: string;
  output: string;
  language: AppLanguage;
}): Promise<{ record: ValidatedDocumentRecord }> {
  return authPost('/api/documents/validate', input);
}
