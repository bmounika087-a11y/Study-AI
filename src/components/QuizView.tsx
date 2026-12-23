import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Star,
  Target,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  QUIZ_TROPHY_IMAGE_URL,
  SUBJECTS,
  computeTopicMastery,
  getLanguageMeta,
  getQuizAchievement,
  getScoreMood,
  getSubjectById,
  type AppLanguage,
  type DifficultyLevel,
  type GeneratedQuiz,
  type QuizEvaluationResult,
} from '../shared/catalog';
import { getMasteryLabel } from '../shared/i18n';
import { assessQuiz, generateQuiz } from '../lib/api';
import {
  logStudyProgress,
  saveQuizAttempt,
  type QuizAttemptDoc,
  type StudentProfileDoc,
} from '../lib/firebase';
import type { NavSection } from './DashboardView';

interface QuizViewProps {
  profile: StudentProfileDoc;
  attempts: QuizAttemptDoc[];
  language: AppLanguage;
  initialTopic?: string;
  onSelectSubject: (subjectId: string) => Promise<void>;
  onAttemptSaved: (attempt: QuizAttemptDoc, addedMinutes: number) => void;
  onNavigate: (section: NavSection, topic?: string) => void;
}

export function QuizView({
  profile,
  attempts,
  language,
  initialTopic,
  onSelectSubject,
  onAttemptSaved,
  onNavigate,
}: QuizViewProps) {
  const subject = getSubjectById(profile.selectedSubjectId);
  const [topic, setTopic] = useState(initialTopic || subject.topics[0] || '');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [questionCount, setQuestionCount] = useState(5);
  const [setupTab, setSetupTab] = useState<'custom' | 'smart' | 'weak_analysis'>('custom');

  const [phase, setPhase] = useState<'setup' | 'active' | 'results'>('setup');
  const [generating, setGenerating] = useState(false);
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [evaluation, setEvaluation] = useState<QuizEvaluationResult | null>(null);
  const [trophyFailed, setTrophyFailed] = useState(false);

  useEffect(() => {
    setTopic(initialTopic || subject.topics[0] || '');
  }, [subject.id, initialTopic]);

  useEffect(() => {
    if (phase !== 'active') return;
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, startedAt]);

  const topicRows = useMemo(() => computeTopicMastery(attempts), [attempts]);
  const weakTopics = topicRows.filter((t) => t.band === 'weak');
  const averageTopics = topicRows.filter((t) => t.band === 'average');
  const strongTopics = topicRows.filter((t) => t.band === 'strong');

  const launchQuiz = async (opts: {
    subjectId: string;
    topic: string;
    difficulty: DifficultyLevel;
    questionCount: number;
    practiceMode: 'standard' | 'weak_topic_boost';
  }) => {
    setError(null);
    setGenerating(true);
    try {
      const generated = await generateQuiz({
        ...opts,
        language,
      });
      setQuiz(generated);
      setAnswers(new Array(generated.questions.length).fill(-1));
      setCurrentIdx(0);
      setEvaluation(null);
      setStartedAt(Date.now());
      setElapsedSeconds(0);
      setPhase('active');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate quiz.');
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTopic = topic.trim() || subject.topics[0];
    await launchQuiz({
      subjectId: profile.selectedSubjectId,
      topic: cleanTopic,
      difficulty,
      questionCount,
      practiceMode: 'standard',
    });
  };

  const handleSelectOption = (optionIdx: number) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[currentIdx] = optionIdx;
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!quiz || grading) return;
    setError(null);
    setGrading(true);
    const duration = Math.max(10, Math.floor((Date.now() - startedAt) / 1000));

    try {
      const result = await assessQuiz({
        subjectId: quiz.subjectId,
        topic: quiz.topic,
        difficulty: quiz.difficulty,
        language,
        questions: quiz.questions,
        selectedAnswers: answers,
      });

      // Immediately show the earned score and answer breakdown.
      setEvaluation(result);
      setElapsedSeconds(duration);
      setPhase('results');

      const addedMinutes = Math.max(2, Math.ceil(duration / 60));
      try {
        const saved = await saveQuizAttempt(profile.uid, {
          subjectId: quiz.subjectId,
          subjectName: quiz.subjectName,
          topic: quiz.topic,
          difficulty: quiz.difficulty,
          totalQuestions: result.totalQuestions,
          correctCount: result.correctCount,
          scorePercent: result.scorePercent,
          durationSeconds: duration,
          strengths: result.strengths,
          weaknesses: result.weaknesses,
          aiFeedback: result.aiFeedback,
          language,
        });
        onAttemptSaved(saved, addedMinutes);
        await logStudyProgress(
          profile.uid,
          profile.totalStudyMinutes,
          profile.streakDays,
          addedMinutes,
        );
      } catch {
        setError('Score shown above, but saving to your history failed temporarily.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not assess quiz submission.');
    } finally {
      setGrading(false);
    }
  };

  const formatDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  };

  const answeredCount = answers.filter((a) => a >= 0).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {phase === 'setup' && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="study-glass-card rounded-3xl overflow-hidden"
        >
          <div className="study-hero-quiz px-6 py-6 sm:px-8 sm:py-7 text-white relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 w-56 h-56 rounded-full bg-sky-300/25 blur-3xl"
            />
            <p className="relative z-10 text-xs font-semibold text-sky-200 mb-1">
              Smart Assessment & Achievements
            </p>
            <h1 className="relative z-10 font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Smart Practice & Quiz Studio
            </h1>
            <p className="relative z-10 text-sm text-indigo-100/95 mt-1.5 max-w-2xl leading-relaxed">
              Generate custom quizzes, launch targeted weak-topic drills, and inspect mastery bands in{' '}
              {getLanguageMeta(language).nativeLabel} ({getLanguageMeta(language).label}).
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
          {/* Mode Selector Tabs */}
          <div className="flex flex-wrap gap-1 p-1 bg-indigo-50/75 border border-indigo-100 rounded-xl w-fit">
            {[
              { id: 'custom', label: 'Custom Quiz' },
              { id: 'smart', label: 'Smart Practice Zone' },
              { id: 'weak_analysis', label: 'Weak Topic Detection' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSetupTab(tab.id as typeof setupTab)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  setupTab === tab.id
                    ? 'study-gradient-bg text-white shadow-sm'
                    : 'text-indigo-900/75 hover:text-indigo-950 hover:bg-white/60'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          {setupTab === 'custom' && (
            <form onSubmit={handleGenerate} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <label className="block space-y-2">
                  <span className="text-sm font-semibold text-slate-800">Subject</span>
                  <select
                    value={profile.selectedSubjectId}
                    onChange={(e) => void onSelectSubject(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-all"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-2">
                  <span className="text-sm font-semibold text-slate-800">Topic</span>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    maxLength={120}
                    required
                    placeholder="Enter a topic or pick one below"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-all"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                {subject.topics.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTopic(preset)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      topic === preset
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                <div className="space-y-2">
                  <span className="text-sm font-semibold text-slate-800 block">Difficulty</span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                    {(['beginner', 'intermediate', 'advanced'] as DifficultyLevel[]).map(
                      (level) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setDifficulty(level)}
                          className={`py-2 px-3 rounded-md text-xs font-semibold capitalize transition-all cursor-pointer whitespace-nowrap ${
                            difficulty === level
                              ? 'bg-white text-indigo-700 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {level}
                        </button>
                      ),
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-800">Questions</span>
                    <span className="text-sm font-mono tabular-nums font-semibold text-indigo-700">
                      {questionCount}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={10}
                    step={1}
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                    <span>3 quick</span>
                    <span>5 standard</span>
                    <span>10 deep</span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={generating}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl study-gradient-bg text-white text-sm font-semibold shadow-md shadow-indigo-600/20 hover:opacity-95 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating Quiz...
                  </>
                ) : (
                  <>
                    <ClipboardCheck className="w-4 h-4" />
                    Generate Quiz
                  </>
                )}
              </button>
            </form>
          )}

          {setupTab === 'smart' && (
            <div className="space-y-5">
              <p className="text-sm text-slate-600">
                Smart Practice automatically builds confidence-boosting extra drills for topics scoring below 80% in your real quiz history.
              </p>

              {topicRows.filter((t) => t.band !== 'strong').length === 0 ? (
                <div className="p-10 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/25 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-500 flex items-center justify-center mx-auto">
                    <Target className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {attempts.length === 0
                      ? 'Take your first quiz to unlock Smart Practice'
                      : 'All assessed topics are currently strong (80%+)'}
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                    You can launch a foundational practice session in {subject.name} right now.
                  </p>
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() =>
                      void launchQuiz({
                        subjectId: subject.id,
                        topic: subject.topics[0],
                        difficulty: 'beginner',
                        questionCount: 5,
                        practiceMode: 'weak_topic_boost',
                      })
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl study-gradient-bg text-white text-xs font-semibold study-btn-lift cursor-pointer"
                  >
                    {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    Practice {subject.topics[0]}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {topicRows
                    .filter((t) => t.band !== 'strong')
                    .map((row) => (
                      <div
                        key={`${row.subjectId}-${row.topic}`}
                        className="border border-indigo-100 bg-white/95 rounded-2xl p-5 flex flex-col justify-between gap-4 study-card-hover"
                      >
                        <div>
                          <p className={`text-xs font-semibold ${row.band === 'weak' ? 'text-rose-700' : 'text-amber-700'}`}>
                            {getMasteryLabel(row.band, language)} · {row.avgScore}% avg
                          </p>
                          <h3 className="font-display text-base font-bold text-slate-900 mt-1">
                            {row.topic}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">{row.subjectName}</p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={generating}
                            onClick={() =>
                              void launchQuiz({
                                subjectId: row.subjectId,
                                topic: row.topic,
                                difficulty: row.band === 'weak' ? 'beginner' : 'intermediate',
                                questionCount: 5,
                                practiceMode: 'weak_topic_boost',
                              })
                            }
                            className="flex-1 px-3 py-2 rounded-xl study-gradient-bg text-white text-xs font-semibold study-btn-lift cursor-pointer whitespace-nowrap"
                          >
                            {generating ? 'Building...' : 'Start Booster Drill'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate('visual', row.topic)}
                            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-colors cursor-pointer"
                            title="Explain Visually"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {setupTab === 'weak_analysis' && (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4">
                  <p className="text-xs font-semibold text-rose-700">
                    {getMasteryLabel('weak', language)} (&lt;60%)
                  </p>
                  <p className="font-display text-2xl font-bold text-rose-700 tabular-nums mt-1">
                    {weakTopics.length}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                  <p className="text-xs font-semibold text-amber-700">
                    {getMasteryLabel('average', language)} (60–79%)
                  </p>
                  <p className="font-display text-2xl font-bold text-amber-700 tabular-nums mt-1">
                    {averageTopics.length}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                  <p className="text-xs font-semibold text-emerald-700">
                    {getMasteryLabel('strong', language)} (80%+)
                  </p>
                  <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1">
                    {strongTopics.length}
                  </p>
                </div>
              </div>

              {topicRows.length === 0 ? (
                <div className="p-8 rounded-xl border border-dashed border-slate-300 text-center text-sm text-slate-500">
                  Complete at least one quiz so StudyAI can analyze your weak, average, and strong topics.
                </div>
              ) : (
                <>
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topicRows} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="topic" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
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
                        <Bar dataKey="avgScore" radius={[6, 6, 0, 0]} maxBarSize={42}>
                          {topicRows.map((entry) => (
                            <Cell
                              key={`${entry.subjectId}-${entry.topic}`}
                              fill={
                                entry.band === 'weak'
                                  ? '#e11d48'
                                  : entry.band === 'average'
                                    ? '#d97706'
                                    : '#059669'
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-3">
                    {topicRows.map((row) => {
                      const barClass =
                        row.band === 'weak'
                          ? 'bg-rose-500'
                          : row.band === 'average'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500';
                      const textClass =
                        row.band === 'weak'
                          ? 'text-rose-700'
                          : row.band === 'average'
                            ? 'text-amber-700'
                            : 'text-emerald-700';

                      return (
                        <div key={`${row.subjectId}-${row.topic}`} className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-800">
                              {row.topic} ·{' '}
                              <span className="font-normal text-slate-500">{row.subjectName}</span>
                            </span>
                            <div className="flex items-center gap-3">
                              <span className={`font-semibold inline-flex items-center gap-1 tabular-nums ${textClass}`}>
                                {row.band === 'weak' && <AlertTriangle className="w-3.5 h-3.5" />}
                                {row.band === 'strong' && <CheckCircle2 className="w-3.5 h-3.5" />}
                                {getMasteryLabel(row.band, language)} · {row.avgScore}%
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  void launchQuiz({
                                    subjectId: row.subjectId,
                                    topic: row.topic,
                                    difficulty: row.band === 'weak' ? 'beginner' : 'intermediate',
                                    questionCount: 5,
                                    practiceMode: row.band === 'weak' ? 'weak_topic_boost' : 'standard',
                                  })
                                }
                                className="font-semibold text-indigo-600 hover:underline cursor-pointer"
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
                </>
              )}
            </div>
          )}
          </div>
        </motion.div>
      )}

      {phase === 'active' && quiz && (
        <div className="study-glass-card rounded-3xl overflow-hidden">
          <div className="px-6 py-4 border-b border-indigo-100/80 bg-gradient-to-r from-sky-50/70 via-white/90 to-indigo-50/70 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-indigo-600 capitalize">
                {quiz.subjectName} · {quiz.difficulty}
              </p>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {quiz.title}
              </h2>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600">
              <span>
                {currentIdx + 1}/{quiz.questions.length}
              </span>
              <span className="font-semibold text-indigo-700">
                {Math.round(((currentIdx + 1) / quiz.questions.length) * 100)}%
              </span>
              <span>{formatDuration(elapsedSeconds)}</span>
            </div>
          </div>

          <div className="h-1.5 bg-indigo-100/70 w-full overflow-hidden">
            <motion.div
              className="h-full w-full study-gradient-bg origin-left"
              initial={false}
              animate={{
                scaleX: (currentIdx + 1) / quiz.questions.length,
              }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            />
          </div>

          <div className="p-6 sm:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={quiz.questions[currentIdx].id}
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div>
                  <p className="text-xs font-semibold text-indigo-600 mb-2">
                    {quiz.questions[currentIdx].conceptTag}
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-900 leading-snug">
                    {quiz.questions[currentIdx].prompt}
                  </h3>
                </div>

                <div className="space-y-3">
                  {quiz.questions[currentIdx].options.map((opt, idx) => {
                    const selected = answers[currentIdx] === idx;
                    const letter = String.fromCharCode(65 + idx);
                    return (
                      <button
                        key={`${quiz.questions[currentIdx].id}-${idx}`}
                        type="button"
                        onClick={() => handleSelectOption(idx)}
                        className={`w-full flex items-start gap-4 p-4 rounded-xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-indigo-600 bg-indigo-50/70 text-slate-900 ring-2 ring-indigo-500/20'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`shrink-0 w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center ${
                            selected
                              ? 'study-gradient-bg text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {letter}
                        </span>
                        <span className="text-sm leading-relaxed pt-0.5">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </AnimatePresence>

            {error && (
              <div
                role="alert"
                className="mt-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  disabled={currentIdx === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Previous
                </button>
                <span className="text-xs text-slate-500 tabular-nums hidden sm:inline">
                  {answeredCount} of {quiz.questions.length} answered
                </span>
              </div>

              {currentIdx < quiz.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(quiz.questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  Next
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSubmit()}
                  disabled={grading}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg study-gradient-bg text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {grading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Assessing...
                    </>
                  ) : (
                    'Submit & Assess'
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {phase === 'results' && quiz && evaluation && (() => {
        const mood = getScoreMood(evaluation.scorePercent);
        const achievement = getQuizAchievement(evaluation.scorePercent);
        const incorrectCount = Math.max(0, evaluation.totalQuestions - evaluation.correctCount);
        const celebrationParticles = [
          { x: -72, y: -42, delay: 0.05, color: '#f59e0b' },
          { x: 76, y: -38, delay: 0.1, color: '#4f46e5' },
          { x: -58, y: 44, delay: 0.14, color: '#10b981' },
          { x: 64, y: 42, delay: 0.08, color: '#eab308' },
          { x: -18, y: -68, delay: 0.12, color: '#7c3aed' },
          { x: 26, y: -64, delay: 0.16, color: '#f59e0b' },
        ];

        return (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-6"
        >
          {/* Achievement Celebration Card */}
          <div className={`relative overflow-hidden border rounded-2xl p-6 sm:p-8 ${achievement.bgClass} ${achievement.borderClass}`}>
            <div className="flex flex-col md:flex-row items-center gap-7 sm:gap-9">
              {/* Visual Trophy / Star / Supportive Ring */}
              <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
                {achievement.celebrate && celebrationParticles.map((p, idx) => (
                  <motion.span
                    key={idx}
                    aria-hidden="true"
                    initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                    animate={{
                      opacity: [0, 1, 0],
                      scale: [0.4, 1.15, 0.5],
                      x: p.x,
                      y: p.y,
                    }}
                    transition={{
                      duration: 1.4,
                      delay: p.delay,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{ backgroundColor: p.color }}
                    className="pointer-events-none absolute w-2.5 h-2.5 rounded-full"
                  />
                ))}

                {achievement.tier === 'high' && !trophyFailed ? (
                  <motion.div
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="relative w-40 h-40 rounded-full overflow-hidden border-4 border-amber-300 shadow-lg bg-[#0f1535]"
                  >
                    <img
                      src={QUIZ_TROPHY_IMAGE_URL}
                      alt="Gold achievement trophy"
                      referrerPolicy="no-referrer"
                      onError={() => setTrophyFailed(true)}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0f1535]/95 via-[#0f1535]/60 to-transparent pt-6 pb-2 text-center">
                      <span className="font-display text-lg font-bold text-amber-200 tabular-nums">
                        {evaluation.scorePercent}%
                      </span>
                    </div>
                  </motion.div>
                ) : (
                  <div className="relative w-40 h-40 flex items-center justify-center">
                    <svg className="w-40 h-40 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                      <circle cx="60" cy="60" r="52" stroke="#e2e8f0" strokeWidth="10" fill="none" />
                      <circle
                        cx="60"
                        cy="60"
                        r="52"
                        stroke={achievement.ringColor}
                        strokeWidth="10"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={`${(evaluation.scorePercent / 100) * 326.7} 326.7`}
                      />
                    </svg>
                    <motion.div
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.35 }}
                      className="absolute inset-0 flex flex-col items-center justify-center"
                    >
                      {achievement.tier === 'high' ? (
                        <Trophy className="w-7 h-7 text-amber-600 mb-1" />
                      ) : achievement.tier === 'medium' ? (
                        <Star className="w-7 h-7 text-indigo-600 fill-indigo-100 mb-1" />
                      ) : (
                        <BookOpenCheck className="w-7 h-7 text-sky-600 mb-1" />
                      )}
                      <span className="font-display text-2xl font-bold text-slate-900 tabular-nums leading-none">
                        {evaluation.scorePercent}%
                      </span>
                      <span className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                        {mood.emoji} {mood.key}
                      </span>
                    </motion.div>
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-4 text-center md:text-left">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-600">
                    {achievement.badgeText} · {quiz.subjectName} · {quiz.topic} · {formatDuration(elapsedSeconds)}
                  </p>
                  <h2 className={`font-display text-2xl sm:text-3xl font-bold tracking-tight ${achievement.textClass}`}>
                    {achievement.headline}
                  </h2>
                  <p className="text-sm font-medium text-slate-700">
                    {achievement.title} — {achievement.message}
                  </p>
                </div>

                {/* Explicit 4-Metric Score Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div className="rounded-xl bg-white/90 border border-slate-200/80 p-3 text-left">
                    <p className="text-[11px] font-medium text-slate-500">Total Marks</p>
                    <p className="font-display text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                      {evaluation.correctCount}/{evaluation.totalQuestions}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/90 border border-emerald-200/80 p-3 text-left">
                    <p className="text-[11px] font-medium text-emerald-700">Correct</p>
                    <p className="font-display text-lg font-bold text-emerald-700 tabular-nums mt-0.5">
                      {evaluation.correctCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/90 border border-rose-200/80 p-3 text-left">
                    <p className="text-[11px] font-medium text-rose-700">Incorrect</p>
                    <p className="font-display text-lg font-bold text-rose-700 tabular-nums mt-0.5">
                      {incorrectCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/90 border border-indigo-200/80 p-3 text-left">
                    <p className="text-[11px] font-medium text-indigo-700">Percentage</p>
                    <p className="font-display text-lg font-bold text-indigo-700 tabular-nums mt-0.5 inline-flex items-center gap-1">
                      {evaluation.scorePercent}%
                      <span aria-hidden="true" className="text-base">{mood.emoji}</span>
                    </p>
                  </div>
                </div>

                {/* Improvement Suggestions & Coaching */}
                <div className="pt-1 space-y-2 text-left">
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {evaluation.aiFeedback}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <p className="text-xs font-semibold text-emerald-700 mb-0.5">Strengths</p>
                      <p className="text-xs text-slate-600">
                        {evaluation.strengths.length > 0
                          ? evaluation.strengths.join(' · ')
                          : 'Great effort getting started—every attempt builds recall.'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-amber-700 mb-0.5">Improvement suggestions</p>
                      <p className="text-xs text-slate-600">
                        {evaluation.weaknesses.length > 0
                          ? `Review ${evaluation.weaknesses.join(', ')} with the Visual Lab or Flashcards before your next attempt.`
                          : 'Keep challenging yourself with higher difficulty or a new B.Tech semester topic!'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap justify-center md:justify-start gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setPhase('setup')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg study-gradient-bg text-white text-sm font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    New Quiz
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('visual', quiz.topic)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:border-indigo-300 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-4 h-4" />
                    Visual Lab
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('flashcards', quiz.topic)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:border-indigo-300 cursor-pointer whitespace-nowrap"
                  >
                    Flashcards
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('tutor', quiz.topic)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:border-indigo-300 cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquareText className="w-4 h-4" />
                    Review with AI
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl p-6 space-y-5">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Question-by-question review
            </h3>

            <div className="divide-y divide-slate-100">
              {quiz.questions.map((q, idx) => {
                const note = evaluation.questionNotes[idx];
                const isCorrect = note?.isCorrect ?? false;
                const selectedOpt = answers[idx] >= 0 ? q.options[answers[idx]] : 'No answer selected';
                const correctOpt = q.options[q.correctIndex];

                return (
                  <div key={q.id} className="py-5 first:pt-2 last:pb-2 space-y-2.5">
                    <div className="flex items-start gap-3">
                      {isCorrect ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1.5 flex-1">
                        <p className="text-xs font-medium text-slate-500">
                          Question {idx + 1} · {q.conceptTag}
                        </p>
                        <p className="text-sm font-semibold text-slate-900">{q.prompt}</p>
                        <p className="text-xs text-slate-600">
                          Your answer: <span className={isCorrect ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>{selectedOpt}</span>
                        </p>
                        {!isCorrect && (
                          <p className="text-xs text-emerald-700 font-medium">
                            Correct answer: {correctOpt}
                          </p>
                        )}
                        <p className="text-xs text-slate-600 leading-relaxed pt-1">
                          {q.explanation}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
        );
      })()}
    </div>
  );
}
