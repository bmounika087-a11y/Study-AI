import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  Compass,
  Eye,
  FileText,
  FileUp,
  Flame,
  Layers,
  Map as MapIcon,
  MessageSquareText,
  Pause,
  Play,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import {
  BTECH_BRANCHES,
  DEFAULT_BTECH_CLASS,
  SUBJECTS,
  computeTopicMastery,
  getLanguageMeta,
  getPerformanceMotivation,
  getQuizAchievement,
  getScoreMood,
  getSubjectById,
  type AppLanguage,
  type BtechClassPreference,
  type BtechSubject,
  type SubjectDefinition,
} from '../shared/catalog';
import { getMasteryLabel } from '../shared/i18n';
import {
  logStudyProgress,
  type QuizAttemptDoc,
  type StudentProfileDoc,
  type StudyPlanDoc,
} from '../lib/firebase';
import type { ProgressSummaryResponse } from '../lib/api';
import { SubjectVisual } from './SubjectVisual';
import { BtechClassBrowser } from './BtechClassBrowser';

export type NavSection =
  | 'dashboard'
  | 'subjects'
  | 'tutor'
  | 'visual'
  | 'quiz'
  | 'flashcards'
  | 'documents'
  | 'content'
  | 'roadmap'
  | 'analytics'
  | 'voice'
  | 'teacher';

interface DashboardViewProps {
  profile: StudentProfileDoc;
  attempts: QuizAttemptDoc[];
  plans: StudyPlanDoc[];
  contentCount: number;
  language: AppLanguage;
  progressSummary?: ProgressSummaryResponse | null;
  btechClass?: BtechClassPreference;
  onChangeBtechClass?: (next: BtechClassPreference) => void;
  onNavigate: (section: NavSection, topic?: string) => void;
  onSelectSubject: (subjectId: string) => void;
  onMinutesLogged: (addedMinutes: number) => void;
}

const TIMER_PRESETS = [
  { id: 'focus', label: '25m Focus', minutes: 25 },
  { id: 'sprint', label: '15m Sprint', minutes: 15 },
  { id: 'break', label: '5m Break', minutes: 5 },
] as const;

export function DashboardView({
  profile,
  attempts,
  plans,
  contentCount,
  language,
  progressSummary,
  btechClass = DEFAULT_BTECH_CLASS,
  onChangeBtechClass,
  onNavigate,
  onSelectSubject,
  onMinutesLogged,
}: DashboardViewProps) {
  const activeSubject: SubjectDefinition = getSubjectById(profile.selectedSubjectId);

  // Focus Study Timer state
  const [presetMinutes, setPresetMinutes] = useState<number>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [loggingMinutes, setLoggingMinutes] = useState<boolean>(false);
  const [timerNotice, setTimerNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setTimerNotice('Session complete. Click Log Session to save your study minutes.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const elapsedMinutes = Math.max(
    1,
    Math.round((presetMinutes * 60 - secondsLeft) / 60),
  );
  const canLogSession = secondsLeft < presetMinutes * 60 || secondsLeft === 0;

  const selectPreset = (minutes: number) => {
    setTimerRunning(false);
    setPresetMinutes(minutes);
    setSecondsLeft(minutes * 60);
    setTimerNotice(null);
  };

  const handleLogFocusSession = async () => {
    if (!canLogSession || loggingMinutes) return;
    const minutesToSave = secondsLeft === 0 ? presetMinutes : elapsedMinutes;
    setLoggingMinutes(true);
    setTimerNotice(null);
    try {
      await logStudyProgress(
        profile.uid,
        profile.totalStudyMinutes,
        profile.streakDays,
        minutesToSave,
      );
      onMinutesLogged(minutesToSave);
      setTimerRunning(false);
      setSecondsLeft(presetMinutes * 60);
      setTimerNotice(`Logged ${minutesToSave} study minute${minutesToSave === 1 ? '' : 's'} to your profile.`);
    } catch {
      setTimerNotice('Could not save study time right now. Please try again.');
    } finally {
      setLoggingMinutes(false);
    }
  };

  const timerDisplay = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60,
  ).padStart(2, '0')}`;

  const metrics = useMemo(() => {
    const activeGoals = plans.filter((p) => p.status !== 'completed').length;
    const completedGoals = plans.filter((p) => p.status === 'completed').length;
    if (progressSummary && progressSummary.totalQuizzes === Math.min(attempts.length, 100)) {
      return {
        totalQuizzes: attempts.length,
        averageScore: progressSummary.averageScore,
        bestScore: progressSummary.bestScore,
        activeGoals,
        completedGoals,
      };
    }
    const totalQuizzes = attempts.length;
    const averageScore =
      totalQuizzes > 0
        ? Math.round(
            attempts.reduce((sum, a) => sum + a.scorePercent, 0) / totalQuizzes,
          )
        : 0;
    const bestScore =
      totalQuizzes > 0 ? Math.max(...attempts.map((a) => a.scorePercent)) : 0;
    return {
      totalQuizzes,
      averageScore,
      bestScore,
      activeGoals,
      completedGoals,
    };
  }, [attempts, plans, progressSummary]);

  const summaryMatchesAttempts =
    Boolean(progressSummary) && progressSummary!.totalQuizzes === Math.min(attempts.length, 100);
  const topicRows = useMemo(
    () => (summaryMatchesAttempts ? progressSummary!.topicMastery : computeTopicMastery(attempts)),
    [summaryMatchesAttempts, progressSummary, attempts],
  );
  const weakTopics = summaryMatchesAttempts
    ? progressSummary!.weakTopics
    : topicRows.filter((t) => t.band === 'weak');
  const avgTopics = topicRows.filter((t) => t.band === 'average');
  const strongTopics = topicRows.filter((t) => t.band === 'strong');

  // Deterministic Exam Readiness (synced from backend /api/progress/summary with local fallback)
  const readiness = useMemo(() => {
    if (metrics.totalQuizzes === 0) return null;
    if (summaryMatchesAttempts && progressSummary?.examReadiness) {
      const { score, label } = progressSummary.examReadiness;
      const strokeColor =
        score >= 80 ? '#10b981' : score >= 60 ? '#4f46e5' : '#e11d48';
      return { score, label, strokeColor };
    }
    const topicTotal = Math.max(1, topicRows.length);
    const strongRatio = (strongTopics.length / topicTotal) * 100;
    const planTotal = plans.length;
    const planRatio =
      planTotal > 0 ? (metrics.completedGoals / planTotal) * 100 : metrics.averageScore;
    const score = Math.round(
      Math.min(100, metrics.averageScore * 0.6 + strongRatio * 0.25 + planRatio * 0.15),
    );
    const label =
      score >= 80 ? 'Exam ready' : score >= 60 ? 'Building momentum' : 'Needs focus';
    const strokeColor =
      score >= 80 ? '#10b981' : score >= 60 ? '#4f46e5' : '#e11d48';
    return { score, label, strokeColor };
  }, [
    metrics,
    summaryMatchesAttempts,
    progressSummary,
    topicRows.length,
    strongTopics.length,
    plans.length,
  ]);

  // Dynamic Next Best Study Action based on real student state
  const nextBestAction = useMemo<{
    title: string;
    detail: string;
    cta: string;
    section: NavSection;
    topic?: string;
    subjectId?: string;
    secondaryCta?: string;
    secondarySection?: NavSection;
  }>(() => {
    if (metrics.totalQuizzes === 0) {
      return {
        title: `Run a diagnostic quiz in ${activeSubject.name}`,
        detail:
          'Complete your first short assessment so StudyAI can calculate your Exam Readiness and detect weak concepts.',
        cta: 'Start Diagnostic Quiz',
        section: 'quiz',
        topic: activeSubject.topics[0],
        subjectId: activeSubject.id,
        secondaryCta: 'Try Flashcards',
        secondarySection: 'flashcards',
      };
    }
    if (weakTopics.length > 0) {
      const target = weakTopics[0];
      return {
        title: `Strengthen ${target.topic} (${target.avgScore}% avg)`,
        detail: `${target.subjectName} · Lowest-scoring topic right now. Use active recall flashcards or a visual breakdown before re-testing.`,
        cta: 'Boost with Flashcards',
        section: 'flashcards',
        topic: target.topic,
        subjectId: target.subjectId,
        secondaryCta: 'Open Visual Lab',
        secondarySection: 'visual',
      };
    }
    const pendingPlan = plans.find((p) => p.status !== 'completed');
    if (pendingPlan) {
      return {
        title: `Complete plan: ${pendingPlan.title}`,
        detail: `Focus area: ${pendingPlan.focusArea} · Est. ${pendingPlan.estimatedMinutes} min.`,
        cta: 'Open Analytics & Plan',
        section: 'analytics',
        secondaryCta: 'Review Flashcards',
        secondarySection: 'flashcards',
      };
    }
    return {
      title: `Push mastery further in ${activeSubject.name}`,
      detail:
        'All tracked topics are above the weak band. Generate a tougher quiz or build a revision sheet in Content Studio.',
      cta: 'Generate Content',
      section: 'content',
      subjectId: activeSubject.id,
      secondaryCta: 'Take a Quiz',
      secondarySection: 'quiz',
    };
  }, [metrics.totalQuizzes, activeSubject, weakTopics, plans]);

  const navigateWithSubject = (section: NavSection, topic?: string, subjectId?: string) => {
    if (subjectId && subjectId !== activeSubject.id) {
      onSelectSubject(subjectId);
    }
    onNavigate(section, topic);
  };

  // Recent Activity Feed from real attempts and plans
  const recentActivity = useMemo(() => {
    const items: Array<{
      id: string;
      kind: 'quiz' | 'plan';
      title: string;
      meta: string;
      timestamp: number;
      score?: number;
      section: NavSection;
    }> = [];

    attempts.slice(0, 5).forEach((a) => {
      items.push({
        id: `quiz-${a.id}`,
        kind: 'quiz',
        title: `Quiz: ${a.topic}`,
        meta: `${a.subjectName} · ${a.correctCount}/${a.totalQuestions} correct`,
        timestamp: a.createdAt?.toMillis() ?? 0,
        score: a.scorePercent,
        section: 'analytics',
      });
    });

    plans.slice(0, 4).forEach((p) => {
      items.push({
        id: `plan-${p.id}`,
        kind: 'plan',
        title: p.title,
        meta: `${p.status === 'completed' ? 'Completed' : 'Planned'} · ${p.focusArea}`,
        timestamp: p.createdAt?.toMillis() ?? 0,
        section: 'analytics',
      });
    });

    return items.sort((a, b) => b.timestamp - a.timestamp).slice(0, 5);
  }, [attempts, plans]);

  const achievements = useMemo(
    () => [
      {
        title: 'First Assessment',
        desc: 'Complete 1 graded quiz',
        unlocked: metrics.totalQuizzes >= 1,
      },
      {
        title: 'Sharp Scorer',
        desc: 'Score 80% or higher on a quiz',
        unlocked: metrics.bestScore >= 80,
      },
      {
        title: 'Perfect Recall',
        desc: 'Achieve 100% accuracy',
        unlocked: metrics.bestScore === 100,
      },
      {
        title: 'Note Builder',
        desc: 'Generate a study material',
        unlocked: contentCount >= 1,
      },
      {
        title: 'Action Oriented',
        desc: 'Complete a study plan item',
        unlocked: metrics.completedGoals >= 1,
      },
      {
        title: 'Multilingual Learner',
        desc: 'Study in Telugu, Hindi, or Tamil',
        unlocked: language !== 'en',
      },
    ],
    [metrics, contentCount, language],
  );

  const trendData = useMemo(() => {
    return [...attempts]
      .reverse()
      .slice(-8)
      .map((a, idx) => ({
        label: `#${idx + 1}`,
        topic: a.topic,
        score: a.scorePercent,
      }));
  }, [attempts]);

  const subjectMastery = useMemo(() => {
    return SUBJECTS.map((subj) => {
      const relevant = attempts.filter((a) => a.subjectId === subj.id);
      const avg =
        relevant.length > 0
          ? Math.round(
              relevant.reduce((sum, a) => sum + a.scorePercent, 0) / relevant.length,
            )
          : 0;
      return {
        name: subj.shortName,
        score: avg,
      };
    });
  }, [attempts]);

  const firstName = profile.displayName.split(' ')[0] || 'Student';
  const languageMeta = getLanguageMeta(language);
  const overallMood =
    metrics.totalQuizzes > 0 ? getScoreMood(metrics.averageScore) : null;
  const overallAchievement =
    metrics.totalQuizzes > 0 ? getQuizAchievement(metrics.averageScore) : null;
  const motivationLine = useMemo(
    () => getPerformanceMotivation(attempts, activeSubject.name),
    [attempts, activeSubject.name],
  );
  const activeBranch =
    BTECH_BRANCHES.find((b) => b.id === btechClass.branchId) ?? BTECH_BRANCHES[0];
  const handleLaunchBtechSubject = (targetSection: NavSection, subj: BtechSubject) => {
    navigateWithSubject(targetSection, subj.name, subj.mappedSubjectId);
  };

  // Daily Learning Challenges (persisted per calendar day in localStorage)
  const todayKey = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const challengeStorageKey = `studyai_daily_challenges_${todayKey}`;
  const [completedChallenges, setCompletedChallenges] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(challengeStorageKey);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  const toggleChallenge = (id: string) => {
    setCompletedChallenges((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        window.localStorage.setItem(challengeStorageKey, JSON.stringify(next));
      } catch {
        // Non-fatal
      }
      return next;
    });
  };

  const dailyChallenges = useMemo(
    () => [
      {
        id: 'quick_quiz',
        title: `Complete 1 quick quiz in ${activeSubject.shortName}`,
        cta: 'Quiz',
        section: 'quiz' as NavSection,
        topic: weakTopics[0]?.topic || activeSubject.topics[0],
      },
      {
        id: 'flashcard_sprint',
        title: 'Flip 5 active-recall flashcards',
        cta: 'Cards',
        section: 'flashcards' as NavSection,
        topic: activeSubject.topics[0],
      },
      {
        id: 'visual_concept',
        title: 'Explore 1 concept visually with diagrams',
        cta: 'Visual Lab',
        section: 'visual' as NavSection,
        topic: weakTopics[0]?.topic || activeSubject.topics[0],
      },
      {
        id: 'ask_tutor',
        title: 'Ask the AI Tutor one tricky doubt',
        cta: 'Ask AI',
        section: 'tutor' as NavSection,
        topic: activeSubject.topics[0],
      },
    ],
    [activeSubject.shortName, activeSubject.topics, weakTopics],
  );
  const dailyDoneCount = dailyChallenges.filter((c) => completedChallenges.includes(c.id)).length;
  const dailyPercent = Math.round((dailyDoneCount / dailyChallenges.length) * 100);

  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = readiness
    ? ringCircumference * (1 - readiness.score / 100)
    : ringCircumference;

  return (
    <div className="space-y-8">
      {/* Starting Page Colorful Welcome & Performance Banner */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="study-welcome-banner relative overflow-hidden rounded-2xl p-6 sm:p-7 text-white shadow-lg shadow-indigo-900/15 flex flex-col md:flex-row md:items-center justify-between gap-5"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -right-12 w-56 h-56 rounded-full bg-amber-300/20 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-1/3 w-64 h-64 rounded-full bg-sky-300/20 blur-2xl"
        />

        <div className="relative z-10 flex items-start sm:items-center gap-4 min-w-0">
          <div
            className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 shadow-sm flex items-center justify-center text-3xl shrink-0"
            aria-hidden="true"
          >
            {overallMood ? overallMood.emoji : '🎓'}
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-semibold text-blue-100">
              {activeBranch.code} · Year {btechClass.year} · Sem {btechClass.semester} · {languageMeta.nativeLabel}
              {overallAchievement ? ` · ${overallAchievement.title}` : ''}
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              {overallMood
                ? `Welcome back, ${firstName} — ${metrics.averageScore}% average`
                : `Welcome, ${firstName} — Start your B.Tech journey`}
            </h2>
            <p className="text-xs sm:text-sm text-indigo-100/95 leading-relaxed max-w-2xl">
              {motivationLine}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('quiz')}
          className="relative z-10 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-indigo-900 text-xs sm:text-sm font-bold shadow-md hover:bg-blue-50 study-btn-lift cursor-pointer whitespace-nowrap shrink-0"
        >
          Start Quiz
          <ArrowRight className="w-4 h-4" />
        </button>
      </motion.section>

      {/* Welcome & Active Subject Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl p-6 sm:p-8 flex flex-col justify-between"
        >
          <div>
            <p className="text-sm font-medium text-indigo-600 mb-2">
              {activeSubject.name} · {languageMeta.nativeLabel} mode
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-3">
              Welcome back, {firstName}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
              {profile.learningGoal || 'Set a clear learning goal to personalize your tutoring and study roadmap.'}
            </p>
          </div>

          <div className="mt-7 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('tutor')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg study-gradient-bg text-white text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
            >
              <MessageSquareText className="w-4 h-4" />
              AI Assistant
            </button>
            <button
              type="button"
              onClick={() => onNavigate('flashcards')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-4 h-4" />
              Flashcards
            </button>
            <button
              type="button"
              onClick={() => onNavigate('visual')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:border-indigo-300 hover:text-indigo-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-4 h-4" />
              Visual Lab
            </button>
            <button
              type="button"
              onClick={() => onNavigate('documents')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:border-indigo-300 hover:text-indigo-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileUp className="w-4 h-4" />
              Upload Docs
            </button>
            <button
              type="button"
              onClick={() => onNavigate('content')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:border-indigo-300 hover:text-indigo-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              Notes & Papers
            </button>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:border-indigo-300 hover:text-indigo-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MapIcon className="w-4 h-4" />
              Roadmap
            </button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 group bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl overflow-hidden flex flex-col"
        >
          <SubjectVisual subject={activeSubject} className="h-40 sm:h-44 lg:h-full lg:min-h-[175px]" />
          <div className="p-5 flex items-center justify-between gap-4 bg-white">
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Current subject</p>
              <h2 className="text-base font-bold text-slate-900 truncate">
                {activeSubject.name}
              </h2>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {activeSubject.topics.slice(0, 2).join(' · ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('subjects')}
              className="shrink-0 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer whitespace-nowrap"
            >
              Switch
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </div>

      {/* Command Center Row: Exam Readiness + Next Best Action + Focus Timer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Exam Readiness Gauge */}
        <div className="lg:col-span-4 bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Exam readiness
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Calculated from quizzes, strong topics, and plans
            </p>
          </div>
          <div className="mt-5 flex items-center gap-5">
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="9"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke={readiness?.strokeColor ?? '#cbd5e1'}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <span className="absolute font-display text-2xl font-bold text-slate-900 tabular-nums">
                {readiness ? `${readiness.score}%` : '—'}
              </span>
            </div>
            <div className="space-y-1 min-w-0">
              <p className="text-sm font-bold text-slate-900">
                {readiness ? readiness.label : 'No data yet'}
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                {readiness
                  ? `${strongTopics.length}/${topicRows.length} topics strong · ${metrics.completedGoals}/${plans.length} plans done.`
                  : 'Take a quiz to compute your real readiness score.'}
              </p>
            </div>
          </div>
        </div>

        {/* Next Best Study Action */}
        <div className="lg:col-span-4 study-sidebar-bg text-white rounded-2xl p-6 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-200">
              <Compass className="w-4 h-4" />
              <span>Next best action</span>
            </div>
            <h2 className="font-display text-lg font-bold leading-snug">
              {nextBestAction.title}
            </h2>
            <p className="text-xs text-indigo-100/85 leading-relaxed">
              {nextBestAction.detail}
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                navigateWithSubject(
                  nextBestAction.section,
                  nextBestAction.topic,
                  nextBestAction.subjectId,
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white text-indigo-900 text-xs font-bold hover:bg-blue-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              {nextBestAction.cta}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            {nextBestAction.secondaryCta && nextBestAction.secondarySection && (
              <button
                type="button"
                onClick={() =>
                  navigateWithSubject(
                    nextBestAction.secondarySection!,
                    nextBestAction.topic,
                    nextBestAction.subjectId,
                  )
                }
                className="px-3.5 py-2 rounded-lg bg-white/10 text-white text-xs font-semibold hover:bg-white/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                {nextBestAction.secondaryCta}
              </button>
            )}
          </div>
        </div>

        {/* Pomodoro Focus Study Timer */}
        <div className="lg:col-span-4 bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              Focus timer
            </h2>
            <div className="flex items-center gap-1">
              {TIMER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectPreset(preset.minutes)}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    presetMinutes === preset.minutes
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {preset.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="my-4 flex items-baseline justify-between gap-3">
            <span className="font-mono text-4xl font-bold text-slate-900 tabular-nums tracking-tight">
              {timerDisplay}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                aria-label={timerRunning ? 'Pause timer' : 'Start timer'}
                className="p-2.5 rounded-lg study-gradient-bg text-white hover:opacity-95 cursor-pointer"
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => selectPreset(presetMinutes)}
                aria-label="Reset timer"
                className="p-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500 truncate">
              {timerNotice || 'Saves directly to your study minutes.'}
            </span>
            <button
              type="button"
              disabled={!canLogSession || loggingMinutes}
              onClick={() => void handleLogFocusSession()}
              className="shrink-0 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              {loggingMinutes ? 'Saving...' : 'Log Session'}
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column Interactive KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('analytics')}
          className="text-left bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 hover:border-indigo-300 rounded-xl p-5 study-card-hover cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500">Average Score</p>
          <p className="font-display text-3xl font-bold text-slate-900 tabular-nums mt-2 flex items-center gap-2">
            <span>{metrics.totalQuizzes > 0 ? `${metrics.averageScore}%` : '—'}</span>
            {overallMood && (
              <span className="text-2xl" role="img" aria-label={overallMood.label}>
                {overallMood.emoji}
              </span>
            )}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {metrics.totalQuizzes > 0
              ? `${metrics.totalQuizzes} quizzes · ${overallMood?.label}`
              : 'No quizzes yet'}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            weakTopics.length > 0
              ? navigateWithSubject('quiz', weakTopics[0].topic, weakTopics[0].subjectId)
              : onNavigate('quiz')
          }
          className="text-left bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 hover:border-rose-300 rounded-xl p-5 study-card-hover cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500">Weak Topics</p>
          <p className="font-display text-3xl font-bold text-rose-600 tabular-nums mt-2">
            {weakTopics.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {avgTopics.length} avg · {strongTopics.length} strong
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('roadmap')}
          className="text-left bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 hover:border-indigo-300 rounded-xl p-5 study-card-hover cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500">Study Minutes</p>
          <p className="font-display text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {profile.totalStudyMinutes}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Day {profile.streakDays} learning streak
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('analytics')}
          className="text-left bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 hover:border-indigo-300 rounded-xl p-5 study-card-hover cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500">Recommendations</p>
          <p className="font-display text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {metrics.activeGoals}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {metrics.completedGoals} completed
          </p>
        </button>
      </div>

      {/* Topic Mastery Alert Strip (only from real attempts) */}
      {weakTopics.length > 0 && (
        <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Weak topics detected from your assessments
              </h2>
              <p className="text-xs text-slate-700 mt-0.5">
                {weakTopics
                  .slice(0, 3)
                  .map((t) => `${t.topic} (${t.avgScore}%)`)
                  .join(' · ')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                navigateWithSubject('visual', weakTopics[0].topic, weakTopics[0].subjectId)
              }
              className="px-3.5 py-2 rounded-lg border border-rose-200 bg-white text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer whitespace-nowrap"
            >
              Explain Visually
            </button>
            <button
              type="button"
              onClick={() =>
                navigateWithSubject('quiz', weakTopics[0].topic, weakTopics[0].subjectId)
              }
              className="px-3.5 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer whitespace-nowrap"
            >
              Smart Practice
            </button>
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Recent score trend
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Last {trendData.length} assessed quizzes
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer whitespace-nowrap"
            >
              Full analytics
            </button>
          </div>

          {trendData.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/60 p-6">
              <BarChart3 className="w-8 h-8 text-indigo-400 mb-3" />
              <p className="text-sm font-semibold text-slate-800">No quiz history yet</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Complete a generated quiz to see your score progression and weak-topic detection here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="mt-4 px-4 py-2 rounded-lg study-gradient-bg text-white text-xs font-semibold cursor-pointer"
              >
                Start First Quiz
              </button>
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f1535',
                      border: 'none',
                      borderRadius: '10px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown) => [`${String(value)}%`, 'Score']}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#scoreFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Subject mastery
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-6">Average accuracy by discipline</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectMastery} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f1535',
                    border: 'none',
                    borderRadius: '10px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown) => [`${String(value)}%`, 'Avg Score']}
                />
                <Bar dataKey="score" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Daily Learning Challenges & Motivation Strip */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-500" />
              Daily Learning Challenges
            </h2>
            <p className="text-xs text-slate-500">
              Small, low-pressure goals to build momentum · Day {profile.streakDays} study streak
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-semibold text-indigo-700 tabular-nums">
              {dailyDoneCount}/{dailyChallenges.length} completed ({dailyPercent}%)
            </span>
            {dailyDoneCount === dailyChallenges.length && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                <Trophy className="w-4 h-4 text-amber-500" />
                Daily Goal Reached!
              </span>
            )}
          </div>
        </div>

        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            initial={false}
            animate={{ width: `${dailyPercent}%` }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="h-full study-gradient-bg rounded-full"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {dailyChallenges.map((challenge) => {
            const done = completedChallenges.includes(challenge.id);
            return (
              <div
                key={challenge.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                  done
                    ? 'border-emerald-200 bg-emerald-50/50'
                    : 'border-slate-200 bg-slate-50/40 hover:border-indigo-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleChallenge(challenge.id)}
                  className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                >
                  {done ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300 shrink-0" />
                  )}
                  <span
                    className={`text-xs sm:text-sm font-medium truncate ${
                      done ? 'text-emerald-800 line-through' : 'text-slate-800'
                    }`}
                  >
                    {challenge.title}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(challenge.section, challenge.topic)}
                  className="text-xs font-semibold text-indigo-600 hover:text-violet-700 shrink-0 cursor-pointer whitespace-nowrap"
                >
                  {challenge.cta}
                </button>
              </div>
            );
          })}
        </div>

        {dailyDoneCount === dailyChallenges.length && (
          <p className="text-xs font-medium text-emerald-700">
            Amazing consistency today, {firstName}! Every small step compounds into semester mastery.
          </p>
        )}
      </motion.section>

      {/* Achievements & Topic Mastery Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-600" />
              Achievements
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {achievements.filter((a) => a.unlocked).length}/{achievements.length} unlocked
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {achievements.map((badge) => (
              <div
                key={badge.title}
                className={`p-3.5 rounded-xl border ${
                  badge.unlocked
                    ? 'border-indigo-200 bg-indigo-50/55'
                    : 'border-slate-200 bg-slate-50/40 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">{badge.title}</p>
                  {badge.unlocked && (
                    <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">{badge.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Topic mastery status
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="text-xs font-semibold text-indigo-600 cursor-pointer"
            >
              Smart Practice
            </button>
          </div>

          {topicRows.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm text-slate-500">
                Complete a quiz to classify topics into weak, average, and strong mastery bands.
              </p>
              <button
                type="button"
                onClick={() => {
                  onSelectSubject(activeSubject.id);
                  onNavigate('quiz');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4" />
                Open Quiz Studio
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {topicRows.slice(0, 5).map((row) => {
                const barClass =
                  row.band === 'weak'
                    ? 'bg-rose-500'
                    : row.band === 'average'
                      ? 'bg-amber-500'
                      : 'bg-emerald-500';
                const labelClass =
                  row.band === 'weak'
                    ? 'text-rose-700'
                    : row.band === 'average'
                      ? 'text-amber-700'
                      : 'text-emerald-700';

                return (
                  <div key={`${row.subjectId}-${row.topic}`} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-slate-800 truncate">{row.topic}</span>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className={`font-semibold tabular-nums whitespace-nowrap inline-flex items-center gap-1 ${labelClass}`}>
                          <span aria-hidden="true">{getScoreMood(row.avgScore).emoji}</span>
                          {getMasteryLabel(row.band, language)} · {row.avgScore}%
                        </span>
                        <button
                          type="button"
                          onClick={() => navigateWithSubject('quiz', row.topic, row.subjectId)}
                          className="text-indigo-600 hover:text-violet-700 font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Practice
                        </button>
                      </div>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barClass}`}
                        style={{ width: `${row.avgScore}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity & Quick Launch */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Recent activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-semibold text-indigo-600 cursor-pointer"
            >
              View all
            </button>
          </div>
          {recentActivity.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              Your latest quizzes and study plan updates will appear here automatically.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentActivity.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.section)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 rounded-lg px-1 -mx-1 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{item.title}</p>
                    <p className="text-xs text-slate-500 truncate">{item.meta}</p>
                  </div>
                  {item.score !== undefined ? (
                    <span className={`text-xs font-bold tabular-nums shrink-0 inline-flex items-center gap-1 ${getScoreMood(item.score).textClass}`}>
                      <span aria-hidden="true">{getScoreMood(item.score).emoji}</span>
                      {item.score}%
                    </span>
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-slate-900 mb-1">
            Quick launch in {activeSubject.name}
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Explore any topic with the AI Assistant, Flashcards, Visual Lab, or Practice Quiz.
          </p>
          <div className="divide-y divide-slate-100">
            {activeSubject.topics.map((topic) => (
              <div key={topic} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <BookOpen className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span className="text-sm font-medium text-slate-800 truncate">{topic}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => onNavigate('flashcards', topic)}
                    className="text-slate-600 hover:text-indigo-600 cursor-pointer whitespace-nowrap"
                  >
                    Cards
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('visual', topic)}
                    className="text-slate-600 hover:text-indigo-600 cursor-pointer whitespace-nowrap"
                  >
                    Visual
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('tutor', topic)}
                    className="text-slate-600 hover:text-indigo-600 cursor-pointer whitespace-nowrap"
                  >
                    Ask AI
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('quiz', topic)}
                    className="text-indigo-600 hover:text-violet-700 cursor-pointer whitespace-nowrap"
                  >
                    Quiz
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* B.Tech Classes, Sections & Separated Semester Subjects */}
      {onChangeBtechClass && (
        <BtechClassBrowser
          value={btechClass}
          onChange={onChangeBtechClass}
          onLaunchSubject={handleLaunchBtechSubject}
          compact
        />
      )}

      {/* Subtle Team Credit */}
      <div className="pt-2 text-center text-xs text-slate-400">
        StudyAI · Crafted by <span className="font-semibold text-indigo-600">Team Zenith</span>
      </div>
    </div>
  );
}
