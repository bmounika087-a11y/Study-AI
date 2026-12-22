import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, MessageSquareText, Save, ClipboardCheck } from 'lucide-react';
import { SUBJECTS, type SubjectDefinition } from '../shared/catalog';
import type { QuizAttemptDoc, StudentProfileDoc } from '../lib/firebase';
import { SubjectVisual } from './SubjectVisual';
import type { NavSection } from './DashboardView';

interface SubjectsViewProps {
  profile: StudentProfileDoc;
  attempts: QuizAttemptDoc[];
  subjects?: SubjectDefinition[];
  onSelectSubject: (subjectId: string) => Promise<void>;
  onUpdateGoal: (goal: string) => Promise<void>;
  onNavigate: (section: NavSection, topic?: string) => void;
}

export function SubjectsView({
  profile,
  attempts,
  subjects = SUBJECTS,
  onSelectSubject,
  onUpdateGoal,
  onNavigate,
}: SubjectsViewProps) {
  const [goalDraft, setGoalDraft] = useState(profile.learningGoal);
  const [savingGoal, setSavingGoal] = useState(false);
  const [goalSaved, setGoalSaved] = useState(false);
  const [selectingId, setSelectingId] = useState<string | null>(null);

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = goalDraft.trim();
    if (!trimmed) return;
    setSavingGoal(true);
    setGoalSaved(false);
    try {
      await onUpdateGoal(trimmed);
      setGoalSaved(true);
      setTimeout(() => setGoalSaved(false), 2500);
    } finally {
      setSavingGoal(false);
    }
  };

  const handlePick = async (subjectId: string) => {
    setSelectingId(subjectId);
    try {
      await onSelectSubject(subjectId);
    } finally {
      setSelectingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Subjects & Learning Focus
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Choose your active discipline to tailor your AI tutor context, quiz generator presets, and study recommendations.
          </p>
        </div>

        <form onSubmit={handleSaveGoal} className="w-full lg:w-[460px] flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={goalDraft}
            onChange={(e) => setGoalDraft(e.target.value)}
            maxLength={160}
            aria-label="Personal learning goal"
            placeholder="Your learning goal (e.g., Ace Calc II midterm)"
            className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={savingGoal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
          >
            {goalSaved ? <Check className="w-4 h-4 text-emerald-400" /> : <Save className="w-4 h-4" />}
            {goalSaved ? 'Saved' : savingGoal ? 'Saving...' : 'Save Goal'}
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {subjects.map((subject, idx) => {
          const isSelected = profile.selectedSubjectId === subject.id;
          const subjectAttempts = attempts.filter((a) => a.subjectId === subject.id);
          const avgScore =
            subjectAttempts.length > 0
              ? Math.round(
                  subjectAttempts.reduce((sum, a) => sum + a.scorePercent, 0) /
                    subjectAttempts.length,
                )
              : null;

          return (
            <motion.article
              key={subject.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
              className={`group bg-white rounded-2xl overflow-hidden flex flex-col border transition-colors ${
                isSelected
                  ? 'border-indigo-500 ring-2 ring-indigo-500/15'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <SubjectVisual subject={subject} className="h-40" />

              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {subject.name}
                    </h2>
                    {isSelected && (
                      <span className="text-xs font-semibold text-indigo-600 whitespace-nowrap">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    {subject.description}
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {subject.topics.join(' · ')}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                    <span>
                      {subjectAttempts.length}{' '}
                      {subjectAttempts.length === 1 ? 'quiz' : 'quizzes'} taken
                    </span>
                    <span className="font-semibold text-slate-800">
                      {avgScore !== null ? `${avgScore}% avg` : 'Not assessed yet'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePick(subject.id)}
                      disabled={selectingId === subject.id || isSelected}
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-indigo-50 text-indigo-700 cursor-default'
                          : 'study-gradient-bg text-white hover:opacity-95'
                      }`}
                    >
                      {isSelected
                        ? 'Selected'
                        : selectingId === subject.id
                          ? 'Setting...'
                          : 'Set Active'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!isSelected) await handlePick(subject.id);
                        onNavigate('tutor');
                      }}
                      title="Ask AI Tutor"
                      className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-700 transition-colors cursor-pointer"
                    >
                      <MessageSquareText className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!isSelected) await handlePick(subject.id);
                        onNavigate('quiz');
                      }}
                      title="Generate Quiz"
                      className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-700 transition-colors cursor-pointer"
                    >
                      <ClipboardCheck className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </div>
  );
}
