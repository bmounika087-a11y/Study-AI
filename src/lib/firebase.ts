import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  TEACHER_BOOTSTRAP_EMAIL,
  type AppLanguage,
  type ContentType,
  type DifficultyLevel,
  type DocumentAnalysisMode,
  type StudyPlanPriority,
  type StudyPlanStatus,
  type VisualDiagramNode,
} from '../shared/catalog';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export interface StudentProfileDoc {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  selectedSubjectId: string;
  learningGoal: string;
  preferredLanguage?: AppLanguage;
  streakDays: number;
  totalStudyMinutes: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TutorMessageDoc {
  id: string;
  ownerId: string;
  subjectId: string;
  role: 'user' | 'assistant';
  content: string;
  topic?: string;
  language?: AppLanguage;
  createdAt: Timestamp | null;
}

export interface QuizAttemptDoc {
  id: string;
  ownerId: string;
  subjectId: string;
  subjectName: string;
  topic: string;
  difficulty: DifficultyLevel;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  durationSeconds: number;
  strengths: string[];
  weaknesses: string[];
  aiFeedback: string;
  language?: AppLanguage;
  createdAt: Timestamp | null;
}

export interface StudyPlanDoc {
  id: string;
  ownerId: string;
  subjectId: string;
  title: string;
  focusArea: string;
  summary: string;
  priority: StudyPlanPriority;
  estimatedMinutes: number;
  status: StudyPlanStatus;
  actionSteps: string[];
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface GeneratedContentDoc {
  id: string;
  ownerId: string;
  subjectId: string;
  subjectName: string;
  contentType: ContentType;
  topic: string;
  title: string;
  difficulty: DifficultyLevel;
  language: AppLanguage;
  body: string;
  createdAt: Timestamp | null;
}

export interface VisualLessonDoc {
  id: string;
  ownerId: string;
  subjectId: string;
  topic: string;
  title: string;
  language: AppLanguage;
  simpleExplanation: string;
  analogy: string;
  keyFormulaOrRule?: string;
  workedExample: string;
  nodes: VisualDiagramNode[];
  createdAt: Timestamp | null;
}

export interface RoadmapMilestoneDoc {
  id: string;
  ownerId: string;
  subjectId: string;
  phaseNumber: number;
  title: string;
  objective: string;
  focusTopics: string[];
  tasks: string[];
  estimatedHours: number;
  targetMastery: number;
  language: AppLanguage;
  status: StudyPlanStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TeacherStudentReport {
  profile: StudentProfileDoc;
  attempts: QuizAttemptDoc[];
  plans: StudyPlanDoc[];
  roadmaps: RoadmapMilestoneDoc[];
}

export interface DocumentRecordDoc {
  id: string;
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
  createdAt: Timestamp | null;
}

function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutStudent(): Promise<void> {
  await signOut(auth);
}

export async function checkIsTeacher(user: User): Promise<boolean> {
  if (user.emailVerified && user.email === TEACHER_BOOTSTRAP_EMAIL) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'teachers', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function loadExistingStudentProfile(
  userId: string,
): Promise<StudentProfileDoc | null> {
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    return snap.exists() ? (snap.data() as StudentProfileDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureStudentProfile(
  user: User,
  profileTemplate?: {
    displayName?: string;
    selectedSubjectId?: string;
    learningGoal?: string;
    preferredLanguage?: AppLanguage;
  },
): Promise<StudentProfileDoc> {
  const path = `users/${user.uid}`;
  const profileRef = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(profileRef);
    if (snap.exists()) {
      return snap.data() as StudentProfileDoc;
    }

    const displayName =
      clampString(profileTemplate?.displayName || user.displayName || 'Student', 100) ||
      'Student';
    const email = clampString(user.email || '', 200);
    const payload: Record<string, unknown> = {
      uid: user.uid,
      displayName,
      email,
      selectedSubjectId: clampString(profileTemplate?.selectedSubjectId || 'mathematics', 64),
      learningGoal: clampString(
        profileTemplate?.learningGoal ||
          'Build strong conceptual mastery through daily practice.',
        160,
      ),
      preferredLanguage: profileTemplate?.preferredLanguage || 'en',
      streakDays: 1,
      totalStudyMinutes: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (user.photoURL && user.photoURL.length <= 500) {
      payload.photoURL = user.photoURL;
    }

    await setDoc(profileRef, payload);
    const createdSnap = await getDoc(profileRef);
    return createdSnap.data() as StudentProfileDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateStudentPreferences(
  userId: string,
  updates: {
    selectedSubjectId?: string;
    learningGoal?: string;
    displayName?: string;
    preferredLanguage?: AppLanguage;
  },
): Promise<void> {
  const path = `users/${userId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.selectedSubjectId !== undefined) {
    payload.selectedSubjectId = clampString(updates.selectedSubjectId, 64);
  }
  if (updates.learningGoal !== undefined) {
    payload.learningGoal = clampString(updates.learningGoal, 160);
  }
  if (updates.displayName !== undefined) {
    const trimmed = clampString(updates.displayName, 100);
    if (trimmed) payload.displayName = trimmed;
  }
  if (updates.preferredLanguage !== undefined) {
    payload.preferredLanguage = updates.preferredLanguage;
  }

  try {
    await updateDoc(doc(db, 'users', userId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function logStudyProgress(
  userId: string,
  currentMinutes: number,
  currentStreak: number,
  addedMinutes: number,
): Promise<void> {
  const path = `users/${userId}`;
  const safeAdded = Math.max(1, Math.min(240, Math.round(addedMinutes)));
  const nextMinutes = Math.min(1000000, Math.max(0, currentMinutes + safeAdded));
  const nextStreak = Math.min(3650, Math.max(1, currentStreak));

  try {
    await updateDoc(doc(db, 'users', userId), {
      totalStudyMinutes: nextMinutes,
      streakDays: nextStreak,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadTutorMessages(
  userId: string,
  subjectId: string,
): Promise<TutorMessageDoc[]> {
  const path = `users/${userId}/tutorMessages`;
  try {
    const q = query(
      collection(db, 'users', userId, 'tutorMessages'),
      where('ownerId', '==', userId),
      where('subjectId', '==', subjectId),
      orderBy('createdAt', 'asc'),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<TutorMessageDoc, 'id'>),
    }));
  } catch {
    try {
      const qFallback = query(
        collection(db, 'users', userId, 'tutorMessages'),
        where('ownerId', '==', userId),
        limit(100),
      );
      const snap = await getDocs(qFallback);
      return snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TutorMessageDoc, 'id'>),
        }))
        .filter((msg) => msg.subjectId === subjectId)
        .sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0));
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function saveTutorMessage(
  userId: string,
  input: {
    subjectId: string;
    role: 'user' | 'assistant';
    content: string;
    topic?: string;
    language?: AppLanguage;
  },
): Promise<TutorMessageDoc> {
  const path = `users/${userId}/tutorMessages`;
  const payload: Record<string, unknown> = {
    ownerId: userId,
    subjectId: clampString(input.subjectId, 64),
    role: input.role,
    content: clampString(input.content, 12000),
    createdAt: serverTimestamp(),
  };
  if (input.topic && input.topic.trim()) {
    payload.topic = clampString(input.topic, 120);
  }
  if (input.language) {
    payload.language = input.language;
  }

  try {
    const ref = await addDoc(collection(db, 'users', userId, 'tutorMessages'), payload);
    const snap = await getDoc(ref);
    return {
      id: ref.id,
      ...(snap.data() as Omit<TutorMessageDoc, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function clearSubjectTutorMessages(
  userId: string,
  subjectId: string,
): Promise<void> {
  const path = `users/${userId}/tutorMessages`;
  try {
    const messages = await loadTutorMessages(userId, subjectId);
    if (messages.length === 0) return;
    const batch = writeBatch(db);
    messages.slice(0, 400).forEach((m) => {
      batch.delete(doc(db, 'users', userId, 'tutorMessages', m.id));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadQuizAttempts(userId: string): Promise<QuizAttemptDoc[]> {
  const path = `users/${userId}/quizAttempts`;
  try {
    const q = query(
      collection(db, 'users', userId, 'quizAttempts'),
      where('ownerId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<QuizAttemptDoc, 'id'>),
    }));
  } catch {
    try {
      const qFallback = query(
        collection(db, 'users', userId, 'quizAttempts'),
        where('ownerId', '==', userId),
        limit(50),
      );
      const snap = await getDocs(qFallback);
      return snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<QuizAttemptDoc, 'id'>),
        }))
        .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function saveQuizAttempt(
  userId: string,
  input: {
    subjectId: string;
    subjectName: string;
    topic: string;
    difficulty: DifficultyLevel;
    totalQuestions: number;
    correctCount: number;
    scorePercent: number;
    durationSeconds: number;
    strengths: string[];
    weaknesses: string[];
    aiFeedback: string;
    language?: AppLanguage;
  },
): Promise<QuizAttemptDoc> {
  const path = `users/${userId}/quizAttempts`;
  const totalQuestions = Math.min(20, Math.max(1, Math.round(input.totalQuestions)));
  const correctCount = Math.min(totalQuestions, Math.max(0, Math.round(input.correctCount)));
  const payload: Record<string, unknown> = {
    ownerId: userId,
    subjectId: clampString(input.subjectId, 64),
    subjectName: clampString(input.subjectName, 80),
    topic: clampString(input.topic, 120),
    difficulty: input.difficulty,
    totalQuestions,
    correctCount,
    scorePercent: Math.min(100, Math.max(0, Math.round(input.scorePercent))),
    durationSeconds: Math.min(7200, Math.max(0, Math.round(input.durationSeconds))),
    strengths: input.strengths.slice(0, 10).map((s) => clampString(s, 300)).filter(Boolean),
    weaknesses: input.weaknesses.slice(0, 10).map((s) => clampString(s, 300)).filter(Boolean),
    aiFeedback: clampString(input.aiFeedback, 4000),
    createdAt: serverTimestamp(),
  };
  if (input.language) {
    payload.language = input.language;
  }

  try {
    const ref = await addDoc(collection(db, 'users', userId, 'quizAttempts'), payload);
    const snap = await getDoc(ref);
    return {
      id: ref.id,
      ...(snap.data() as Omit<QuizAttemptDoc, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteQuizAttempt(userId: string, attemptId: string): Promise<void> {
  const path = `users/${userId}/quizAttempts/${attemptId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'quizAttempts', attemptId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadStudyPlans(userId: string): Promise<StudyPlanDoc[]> {
  const path = `users/${userId}/studyPlans`;
  try {
    const q = query(
      collection(db, 'users', userId, 'studyPlans'),
      where('ownerId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<StudyPlanDoc, 'id'>),
    }));
  } catch {
    try {
      const qFallback = query(
        collection(db, 'users', userId, 'studyPlans'),
        where('ownerId', '==', userId),
        limit(30),
      );
      const snap = await getDocs(qFallback);
      return snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<StudyPlanDoc, 'id'>),
        }))
        .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function saveStudyPlanItem(
  userId: string,
  input: {
    subjectId: string;
    title: string;
    focusArea: string;
    summary: string;
    priority: StudyPlanPriority;
    estimatedMinutes: number;
    actionSteps: string[];
  },
): Promise<StudyPlanDoc> {
  const path = `users/${userId}/studyPlans`;
  const payload = {
    ownerId: userId,
    subjectId: clampString(input.subjectId, 64),
    title: clampString(input.title, 160),
    focusArea: clampString(input.focusArea, 160),
    summary: clampString(input.summary, 2000),
    priority: input.priority,
    estimatedMinutes: Math.min(300, Math.max(5, Math.round(input.estimatedMinutes))),
    status: 'pending' as StudyPlanStatus,
    actionSteps: input.actionSteps.slice(0, 8).map((s) => clampString(s, 300)).filter(Boolean),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, 'users', userId, 'studyPlans'), payload);
    const snap = await getDoc(ref);
    return {
      id: ref.id,
      ...(snap.data() as Omit<StudyPlanDoc, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStudyPlanStatus(
  userId: string,
  planId: string,
  status: StudyPlanStatus,
): Promise<void> {
  const path = `users/${userId}/studyPlans/${planId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'studyPlans', planId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudyPlanItem(userId: string, planId: string): Promise<void> {
  const path = `users/${userId}/studyPlans/${planId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'studyPlans', planId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Generative Content Library CRUD
export async function loadGeneratedContent(userId: string): Promise<GeneratedContentDoc[]> {
  const path = `users/${userId}/generatedContent`;
  try {
    const q = query(
      collection(db, 'users', userId, 'generatedContent'),
      where('ownerId', '==', userId),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<GeneratedContentDoc, 'id'>),
      }))
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveGeneratedContent(
  userId: string,
  input: {
    subjectId: string;
    subjectName: string;
    contentType: ContentType;
    topic: string;
    title: string;
    difficulty: DifficultyLevel;
    language: AppLanguage;
    body: string;
  },
): Promise<GeneratedContentDoc> {
  const path = `users/${userId}/generatedContent`;
  const payload = {
    ownerId: userId,
    subjectId: clampString(input.subjectId, 64),
    subjectName: clampString(input.subjectName, 80),
    contentType: input.contentType,
    topic: clampString(input.topic, 140),
    title: clampString(input.title, 180),
    difficulty: input.difficulty,
    language: input.language,
    body: clampString(input.body, 24000),
    createdAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, 'users', userId, 'generatedContent'), payload);
    const snap = await getDoc(ref);
    return {
      id: ref.id,
      ...(snap.data() as Omit<GeneratedContentDoc, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteGeneratedContent(userId: string, contentId: string): Promise<void> {
  const path = `users/${userId}/generatedContent/${contentId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'generatedContent', contentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Visual AI Lessons CRUD
export async function loadVisualLessons(userId: string): Promise<VisualLessonDoc[]> {
  const path = `users/${userId}/visualLessons`;
  try {
    const q = query(
      collection(db, 'users', userId, 'visualLessons'),
      where('ownerId', '==', userId),
      limit(25),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<VisualLessonDoc, 'id'>),
      }))
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveVisualLesson(
  userId: string,
  input: {
    subjectId: string;
    topic: string;
    title: string;
    language: AppLanguage;
    simpleExplanation: string;
    analogy: string;
    keyFormulaOrRule?: string;
    workedExample: string;
    nodes: VisualDiagramNode[];
  },
): Promise<VisualLessonDoc> {
  const path = `users/${userId}/visualLessons`;
  const payload: Record<string, unknown> = {
    ownerId: userId,
    subjectId: clampString(input.subjectId, 64),
    topic: clampString(input.topic, 140),
    title: clampString(input.title, 180),
    language: input.language,
    simpleExplanation: clampString(input.simpleExplanation, 4000),
    analogy: clampString(input.analogy, 1500),
    workedExample: clampString(input.workedExample, 3000),
    nodes: input.nodes.slice(0, 8),
    createdAt: serverTimestamp(),
  };
  if (input.keyFormulaOrRule && input.keyFormulaOrRule.trim()) {
    payload.keyFormulaOrRule = clampString(input.keyFormulaOrRule, 500);
  }

  try {
    const ref = await addDoc(collection(db, 'users', userId, 'visualLessons'), payload);
    const snap = await getDoc(ref);
    return {
      id: ref.id,
      ...(snap.data() as Omit<VisualLessonDoc, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteVisualLesson(userId: string, lessonId: string): Promise<void> {
  const path = `users/${userId}/visualLessons/${lessonId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'visualLessons', lessonId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Personalized Learning Roadmap CRUD
export async function loadRoadmapMilestones(userId: string): Promise<RoadmapMilestoneDoc[]> {
  const path = `users/${userId}/roadmaps`;
  try {
    const q = query(
      collection(db, 'users', userId, 'roadmaps'),
      where('ownerId', '==', userId),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<RoadmapMilestoneDoc, 'id'>),
      }))
      .sort((a, b) => a.phaseNumber - b.phaseNumber);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveRoadmapMilestone(
  userId: string,
  input: {
    subjectId: string;
    phaseNumber: number;
    title: string;
    objective: string;
    focusTopics: string[];
    tasks: string[];
    estimatedHours: number;
    targetMastery: number;
    language: AppLanguage;
  },
): Promise<RoadmapMilestoneDoc> {
  const path = `users/${userId}/roadmaps`;
  const payload = {
    ownerId: userId,
    subjectId: clampString(input.subjectId, 64),
    phaseNumber: Math.min(12, Math.max(1, Math.round(input.phaseNumber))),
    title: clampString(input.title, 160),
    objective: clampString(input.objective, 800),
    focusTopics: input.focusTopics.slice(0, 8).map((s) => clampString(s, 300)).filter(Boolean),
    tasks: input.tasks.slice(0, 8).map((s) => clampString(s, 300)).filter(Boolean),
    estimatedHours: Math.min(100, Math.max(1, Math.round(input.estimatedHours))),
    targetMastery: Math.min(100, Math.max(50, Math.round(input.targetMastery))),
    language: input.language,
    status: 'pending' as StudyPlanStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, 'users', userId, 'roadmaps'), payload);
    const snap = await getDoc(ref);
    return {
      id: ref.id,
      ...(snap.data() as Omit<RoadmapMilestoneDoc, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRoadmapMilestoneStatus(
  userId: string,
  roadmapId: string,
  status: StudyPlanStatus,
): Promise<void> {
  const path = `users/${userId}/roadmaps/${roadmapId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'roadmaps', roadmapId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRoadmapMilestone(userId: string, roadmapId: string): Promise<void> {
  const path = `users/${userId}/roadmaps/${roadmapId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'roadmaps', roadmapId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Teacher Dashboard: Load real student profiles & assessment reports (teacher-verified by Firestore rules)
export async function loadTeacherReports(): Promise<TeacherStudentReport[]> {
  const path = 'users';
  try {
    const usersSnap = await getDocs(query(collection(db, 'users'), limit(50)));
    const profiles = usersSnap.docs.map((d) => d.data() as StudentProfileDoc);

    const reports = await Promise.all(
      profiles.map(async (profile) => {
        const [attemptsSnap, plansSnap, roadmapSnap] = await Promise.all([
          getDocs(query(collection(db, 'users', profile.uid, 'quizAttempts'), limit(40))).catch(
            () => null,
          ),
          getDocs(query(collection(db, 'users', profile.uid, 'studyPlans'), limit(20))).catch(
            () => null,
          ),
          getDocs(query(collection(db, 'users', profile.uid, 'roadmaps'), limit(20))).catch(
            () => null,
          ),
        ]);

        const attempts = attemptsSnap
          ? attemptsSnap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<QuizAttemptDoc, 'id'>) }))
              .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0))
          : [];
        const plans = plansSnap
          ? plansSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyPlanDoc, 'id'>) }))
          : [];
        const roadmaps = roadmapSnap
          ? roadmapSnap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<RoadmapMilestoneDoc, 'id'>) }))
              .sort((a, b) => a.phaseNumber - b.phaseNumber)
          : [];

        return { profile, attempts, plans, roadmaps };
      }),
    );

    return reports.sort((a, b) => b.attempts.length - a.attempts.length);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// Uploaded Document Metadata & Analysis History CRUD (owner-only, no binary blobs)
export async function loadDocumentHistory(userId: string): Promise<DocumentRecordDoc[]> {
  const path = `users/${userId}/documents`;
  try {
    const q = query(
      collection(db, 'users', userId, 'documents'),
      where('ownerId', '==', userId),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<DocumentRecordDoc, 'id'>),
      }))
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveDocumentRecord(
  userId: string,
  input: {
    subjectId: string;
    subjectName: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    mode: DocumentAnalysisMode;
    title: string;
    output: string;
    language: AppLanguage;
  },
): Promise<DocumentRecordDoc> {
  const path = `users/${userId}/documents`;
  const payload = {
    ownerId: userId,
    subjectId: clampString(input.subjectId, 64),
    subjectName: clampString(input.subjectName, 80),
    fileName: clampString(input.fileName, 160),
    mimeType: clampString(input.mimeType, 100),
    sizeBytes: Math.min(5_242_880, Math.max(1, Math.round(input.sizeBytes))),
    mode: input.mode,
    title: clampString(input.title, 180),
    output: clampString(input.output, 24000),
    language: input.language,
    createdAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, 'users', userId, 'documents'), payload);
    const snap = await getDoc(ref);
    return {
      id: ref.id,
      ...(snap.data() as Omit<DocumentRecordDoc, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteDocumentRecord(userId: string, documentId: string): Promise<void> {
  const path = `users/${userId}/documents/${documentId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'documents', documentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
