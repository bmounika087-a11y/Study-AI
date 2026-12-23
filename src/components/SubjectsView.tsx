import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, MessageSquareText, Save, ClipboardCheck } from 'lucide-react';
import {
  DEFAULT_BTECH_CLASS,
  SUBJECTS,
  type BtechClassPreference,
  type BtechSubject,
  type SubjectDefinition,
} from '../shared/catalog';
import type { QuizAttemptDoc, StudentProfileDoc } from '../lib/firebase';
import { SubjectVisual } from './SubjectVisual';
import { BtechClassBrowser } from './BtechClassBrowser';
import type { NavSection } from './DashboardView';

interface SubjectsViewProps {
  profile: StudentProfileDoc;
  attempts: QuizAttemptDoc[];
  subjects?: SubjectDefinition[];
  btechClass?: BtechClassPreference;
  onChangeBtechClass?: (next: BtechClassPreference) => void;
  onSelectSubject: (subjectId: string) => Promise<void>;
  onUpdateGoal: (goal: string) => Promise<void>;
  onNavigate: (section: NavSection, topic?: string) => void;
}

export function SubjectsView({
  profile,
  attempts,
  subjects = SUBJECTS,
  btechClass = DEFAULT_BTECH_CLASS,
  onChangeBtechClass,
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
      <div className="study-hero-subjects relative overflow-hidden rounded-2xl p-6 sm:p-8 text-white shadow-lg shadow-sky-900/15 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-10 w-52 h-52 rounded-full bg-teal-300/20 blur-2xl"
        />
        <div className="relative z-10">
          <p className="text-xs font-semibold text-teal-100 mb-1.5">
            B.Tech Academic Hub · 8 Branches · Sem 1–8
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            B.Tech Curriculum & Study Focus
          </h1>
          <p className="text-sm text-sky-100/95 mt-1.5 max-w-2xl leading-relaxed">
            Organize your 1st to Final Year semester subjects across CSE, AI & ML, Data Science, ECE, EEE, MECH, CIVIL, and other branches—customizable to your university syllabus.
          </p>
        </div>

        <form onSubmit={handleSaveGoal} className="relative z-10 w-full lg:w-[460px] flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={goalDraft}
            onChange={(e) => setGoalDraft(e.target.value)}
            maxLength={160}
            aria-label="Personal learning goal"
            placeholder="Your learning goal (e.g., Ace Calc II midterm)"
            className="flex-1 px-4 py-2.5 rounded-xl border border-white/30 bg-white/95 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-300/60"
          />
          <button
            type="submit"
            disabled={savingGoal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-950/85 hover:bg-slate-950 text-white text-sm font-semibold study-btn-lift disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
          >
            {goalSaved ? <Check className="w-4 h-4 text-emerald-400" /> : <Save className="w-4 h-4" />}
            {goalSaved ? 'Saved' : savingGoal ? 'Saving...' : 'Save Goal'}
          </button>
        </form>
      </div>

      {onChangeBtechClass && (
        <BtechClassBrowser
          value={btechClass}
          onChange={onChangeBtechClass}
          onLaunchSubject={async (section, subj: BtechSubject) => {
            if (profile.selectedSubjectId !== subj.mappedSubjectId) {
              await handlePick(subj.mappedSubjectId);
            }
            onNavigate(section, subj.name);
          }}
        />
      )}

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
              className={`group bg-white/90 backdrop-blur-md shadow-sm shadow-indigo-950/5 rounded-2xl overflow-hidden flex flex-col border transition-colors ${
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
