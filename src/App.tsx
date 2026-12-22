/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Eye,
  FileText,
  FileUp,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Map as MapIcon,
  Menu,
  MessageSquareText,
  Mic,
  X,
} from 'lucide-react';
import {
  auth,
  checkIsTeacher,
  ensureStudentProfile,
  loadExistingStudentProfile,
  loadGeneratedContent,
  loadQuizAttempts,
  loadStudyPlans,
  signInWithGoogle,
  signOutStudent,
  updateStudentPreferences,
  type QuizAttemptDoc,
  type StudentProfileDoc,
  type StudyPlanDoc,
} from './lib/firebase';
import {
  checkBackendHealth,
  fetchCurrentUser,
  fetchProgressSummary,
  fetchSubjectsCatalog,
  registerStudentSession,
  verifyAuthSession,
  type ProgressSummaryResponse,
} from './lib/api';
import {
  SUBJECTS,
  getSubjectById,
  type AppLanguage,
  type SubjectDefinition,
} from './shared/catalog';
import { UI_LABELS } from './shared/i18n';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { DashboardView, type NavSection } from './components/DashboardView';
import { SubjectsView } from './components/SubjectsView';
import { TutorView } from './components/TutorView';
import { VisualLearningView } from './components/VisualLearningView';
import { QuizView } from './components/QuizView';
import { FlashcardsView } from './components/FlashcardsView';
import { DocumentsView } from './components/DocumentsView';
import { ContentStudioView } from './components/ContentStudioView';
import { RoadmapView } from './components/RoadmapView';
import { AnalyticsView } from './components/AnalyticsView';
import { VoiceAssistantView } from './components/VoiceAssistantView';
import { TeacherDashboardView } from './components/TeacherDashboardView';

function StudyAIApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isTeacher, setIsTeacher] = useState(false);
  const [profile, setProfile] = useState<StudentProfileDoc | null>(null);
  const [attempts, setAttempts] = useState<QuizAttemptDoc[]>([]);
  const [plans, setPlans] = useState<StudyPlanDoc[]>([]);
  const [contentCount, setContentCount] = useState(0);
  const [language, setLanguage] = useState<AppLanguage>('en');
  const [catalogSubjects, setCatalogSubjects] = useState<SubjectDefinition[]>(SUBJECTS);
  const [progressSummary, setProgressSummary] = useState<ProgressSummaryResponse | null>(null);

  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const [section, setSection] = useState<NavSection>('dashboard');
  const [topicHint, setTopicHint] = useState<string | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Verify backend availability and hydrate the authoritative subject catalog on startup.
  useEffect(() => {
    let active = true;
    void checkBackendHealth().catch(() => null);
    void fetchSubjectsCatalog()
      .then(({ subjects }) => {
        if (!active || !Array.isArray(subjects) || subjects.length === 0) return;
        const merged = subjects.map((item) => {
          const base = getSubjectById(item.id);
          return {
            ...base,
            id: item.id,
            name: item.name,
            shortName: item.shortName,
            description: item.description,
            topics: item.topics,
          };
        });
        setCatalogSubjects(merged);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setProfile(null);
        setAttempts([]);
        setPlans([]);
        setProgressSummary(null);
        setIsTeacher(false);
        setContentCount(0);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    setLoadingWorkspace(true);
    setWorkspaceError(null);

    const bootstrapAuthAndProfile = async () => {
      const existing = await loadExistingStudentProfile(user.uid).catch(() => null);
      if (existing) {
        const [session, currentUser] = await Promise.all([
          verifyAuthSession().catch(() => null),
          fetchCurrentUser().catch(() => null),
        ]);
        return {
          prof: existing,
          serverIsTeacher: Boolean(session?.user.isTeacher || currentUser?.isTeacher),
        };
      }

      const registration = await registerStudentSession({
        displayName: user.displayName || undefined,
        selectedSubjectId: 'mathematics',
        preferredLanguage: 'en',
      }).catch(() => null);
      const [createdProfile, currentUser] = await Promise.all([
        ensureStudentProfile(user, registration?.profileTemplate),
        fetchCurrentUser().catch(() => null),
      ]);
      return {
        prof: createdProfile,
        serverIsTeacher: Boolean(registration?.isTeacher || currentUser?.isTeacher),
      };
    };

    Promise.all([
      bootstrapAuthAndProfile(),
      checkIsTeacher(user),
      loadQuizAttempts(user.uid).catch(() => [] as QuizAttemptDoc[]),
      loadStudyPlans(user.uid).catch(() => [] as StudyPlanDoc[]),
      loadGeneratedContent(user.uid).catch(() => []),
    ])
      .then(([{ prof, serverIsTeacher }, teacherFlag, loadedAttempts, loadedPlans, loadedContent]) => {
        if (!active) return;
        setProfile(prof);
        setLanguage(prof.preferredLanguage ?? 'en');
        setIsTeacher(Boolean(teacherFlag || serverIsTeacher));
        setAttempts(loadedAttempts);
        setPlans(loadedPlans);
        setContentCount(loadedContent.length);
      })
      .catch(() => {
        if (!active) return;
        setWorkspaceError(
          'Could not load your study workspace. Please refresh and try again.',
        );
      })
      .finally(() => {
        if (active) setLoadingWorkspace(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Keep server-computed student progress summary synced with quizzes & study plans.
  const profileUid = profile?.uid;
  useEffect(() => {
    if (!authReady || !user || !profileUid) return;
    let active = true;
    const totalPlans = plans.length;
    const completedPlans = plans.filter((p) => p.status === 'completed').length;

    fetchProgressSummary({
      attempts: attempts.slice(0, 100).map((a) => ({
        subjectId: a.subjectId,
        subjectName: a.subjectName,
        topic: a.topic,
        scorePercent: a.scorePercent,
      })),
      totalPlans,
      completedPlans,
    })
      .then((summary) => {
        if (active) setProgressSummary(summary);
      })
      .catch(() => {
        // Fallback to local computation inside views if temporarily offline.
      });

    return () => {
      active = false;
    };
  }, [authReady, user, profileUid, attempts, plans]);

  const handleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in was canceled before finishing.');
      } else {
        setAuthError('Could not complete Google sign-in. Please allow popups and try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    await signOutStudent();
    setSection('dashboard');
  };

  const handleNavigate = (next: NavSection, topic?: string) => {
    setSection(next);
    setTopicHint(topic);
    setMobileMenuOpen(false);
  };

  const handleSelectSubject = async (subjectId: string) => {
    if (!profile) return;
    setProfile({ ...profile, selectedSubjectId: subjectId });
    try {
      await updateStudentPreferences(profile.uid, { selectedSubjectId: subjectId });
    } catch {
      // Keep UI responsive if Firestore write is temporarily unavailable.
    }
  };

  const handleUpdateGoal = async (learningGoal: string) => {
    if (!profile) return;
    setProfile({ ...profile, learningGoal });
    try {
      await updateStudentPreferences(profile.uid, { learningGoal });
    } catch {
      // Keep UI responsive if Firestore write is temporarily unavailable.
    }
  };

  const handleChangeLanguage = async (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    if (!profile) return;
    setProfile({ ...profile, preferredLanguage: nextLang });
    try {
      await updateStudentPreferences(profile.uid, { preferredLanguage: nextLang });
    } catch {
      // Keep UI responsive if Firestore write is temporarily unavailable.
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f7fb]">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
          Preparing StudyAI...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen onSignIn={() => void handleSignIn()} signingIn={signingIn} error={authError} />
    );
  }

  if (loadingWorkspace || !profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f6f7fb] p-6 gap-4">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
        <p className="text-sm text-slate-600">
          {workspaceError || 'Loading your personalized study ecosystem...'}
        </p>
        {workspaceError && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg study-gradient-bg text-white text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  const t = UI_LABELS[language];

  const navItems: Array<{
    id: NavSection;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { id: 'subjects', label: t.navSubjects, icon: BookOpen },
    { id: 'tutor', label: t.navAssistant, icon: MessageSquareText },
    { id: 'visual', label: t.navVisual, icon: Eye },
    { id: 'quiz', label: t.navQuiz, icon: ClipboardCheck },
    { id: 'flashcards', label: t.navFlashcards, icon: Layers },
    { id: 'documents', label: t.navDocuments, icon: FileUp },
    { id: 'content', label: t.navContent, icon: FileText },
    { id: 'roadmap', label: t.navRoadmap, icon: MapIcon },
    { id: 'analytics', label: t.navAnalytics, icon: BarChart3 },
    { id: 'voice', label: t.navVoice, icon: Mic },
    ...(isTeacher
      ? [{ id: 'teacher' as NavSection, label: t.navTeacher, icon: GraduationCap }]
      : []),
  ];

  const activeSubject =
    catalogSubjects.find((s) => s.id === profile.selectedSubjectId) ??
    getSubjectById(profile.selectedSubjectId);
  const currentNavLabel =
    navItems.find((item) => item.id === section)?.label ?? t.navDashboard;

  const sidebarContent = (
    <div className="flex flex-col h-full text-indigo-100">
      <div className="px-6 pt-5 pb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="text-left cursor-pointer shrink-0"
        >
          <span className="block font-display text-xl font-bold tracking-tight text-white whitespace-nowrap leading-tight">
            Study<span className="text-blue-400">AI</span>
          </span>
          <span className="block text-[10px] font-semibold tracking-wider text-indigo-300/90 uppercase mt-0.5">
            Team Zenith
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-indigo-200 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Multilingual Switch: English / Telugu */}
      <div className="px-4 pb-4">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/10">
          <button
            type="button"
            onClick={() => void handleChangeLanguage('en')}
            className={`py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              language === 'en'
                ? 'bg-white text-indigo-900 shadow-sm'
                : 'text-indigo-200 hover:text-white'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => void handleChangeLanguage('te')}
            className={`py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              language === 'te'
                ? 'bg-white text-indigo-900 shadow-sm'
                : 'text-indigo-200 hover:text-white'
            }`}
          >
            తెలుగు
          </button>
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'study-gradient-bg text-white shadow-md shadow-indigo-950/35'
                  : 'text-indigo-200/85 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="px-2">
          <p className="text-xs text-indigo-300/80">
            {isTeacher ? 'Teacher & Student' : 'Student account'}
          </p>
          <p className="text-sm font-semibold text-white truncate">{profile.displayName}</p>
          <p className="text-xs text-indigo-300/75 truncate">{profile.email}</p>
        </div>

        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-indigo-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          {t.signOut}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f7fb] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 study-sidebar-bg sticky top-0 h-screen print:hidden">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/50 z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 w-64 z-50 study-sidebar-bg lg:hidden shadow-2xl"
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                {activeSubject.name}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {currentNavLabel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleNavigate('quiz')}
            className="px-4 py-2 rounded-lg study-gradient-bg text-white text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
          >
            {t.newQuiz}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {section === 'dashboard' && (
                <DashboardView
                  profile={profile}
                  attempts={attempts}
                  plans={plans}
                  contentCount={contentCount}
                  language={language}
                  progressSummary={progressSummary}
                  onNavigate={handleNavigate}
                  onSelectSubject={(id) => void handleSelectSubject(id)}
                  onMinutesLogged={(addedMinutes) =>
                    setProfile((prev) =>
                      prev
                        ? {
                            ...prev,
                            totalStudyMinutes: prev.totalStudyMinutes + addedMinutes,
                          }
                        : prev,
                    )
                  }
                />
              )}

              {section === 'subjects' && (
                <SubjectsView
                  profile={profile}
                  attempts={attempts}
                  subjects={catalogSubjects}
                  onSelectSubject={handleSelectSubject}
                  onUpdateGoal={handleUpdateGoal}
                  onNavigate={handleNavigate}
                />
              )}

              {section === 'tutor' && (
                <TutorView
                  profile={profile}
                  language={language}
                  initialTopic={topicHint}
                  onSelectSubject={handleSelectSubject}
                />
              )}

              {section === 'visual' && (
                <VisualLearningView
                  profile={profile}
                  language={language}
                  initialTopic={topicHint}
                  onSelectSubject={handleSelectSubject}
                />
              )}

              {section === 'quiz' && (
                <QuizView
                  profile={profile}
                  attempts={attempts}
                  language={language}
                  initialTopic={topicHint}
                  onSelectSubject={handleSelectSubject}
                  onAttemptSaved={(saved, addedMinutes) => {
                    setAttempts((prev) => [saved, ...prev]);
                    setProfile((prev) =>
                      prev
                        ? {
                            ...prev,
                            totalStudyMinutes: prev.totalStudyMinutes + addedMinutes,
                          }
                        : prev,
                    );
                  }}
                  onNavigate={handleNavigate}
                />
              )}

              {section === 'flashcards' && (
                <FlashcardsView
                  profile={profile}
                  attempts={attempts}
                  language={language}
                  initialTopic={topicHint}
                  onSelectSubject={handleSelectSubject}
                  onContentCreated={() => setContentCount((c) => c + 1)}
                />
              )}

              {section === 'documents' && (
                <DocumentsView
                  profile={profile}
                  language={language}
                  onSelectSubject={handleSelectSubject}
                  onContentCreated={() => setContentCount((c) => c + 1)}
                  onNavigate={handleNavigate}
                />
              )}

              {section === 'content' && (
                <ContentStudioView
                  profile={profile}
                  language={language}
                  onSelectSubject={handleSelectSubject}
                  onContentCreated={() => setContentCount((c) => c + 1)}
                />
              )}

              {section === 'roadmap' && (
                <RoadmapView
                  profile={profile}
                  attempts={attempts}
                  language={language}
                  onNavigate={handleNavigate}
                />
              )}

              {section === 'analytics' && (
                <AnalyticsView
                  profile={profile}
                  attempts={attempts}
                  plans={plans}
                  language={language}
                  progressSummary={progressSummary}
                  onAttemptDeleted={(id) =>
                    setAttempts((prev) => prev.filter((a) => a.id !== id))
                  }
                  onPlansChanged={setPlans}
                  onNavigate={handleNavigate}
                />
              )}

              {section === 'voice' && (
                <VoiceAssistantView
                  profile={profile}
                  language={language}
                  onSelectSubject={handleSelectSubject}
                />
              )}

              {section === 'teacher' && isTeacher && (
                <TeacherDashboardView language={language} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudyAIApp />
    </ErrorBoundary>
  );
}
