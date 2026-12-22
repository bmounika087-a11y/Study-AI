import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FileUp,
  Loader2,
  Map as MapIcon,
  MessageSquareText,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  computeTopicMastery,
  getSubjectById,
  type AppLanguage,
  type StudyPlanStatus,
} from '../shared/catalog';
import { generateLearningRoadmap, synthesizeVoice } from '../lib/api';
import {
  deleteRoadmapMilestone,
  loadRoadmapMilestones,
  saveRoadmapMilestone,
  updateRoadmapMilestoneStatus,
  type QuizAttemptDoc,
  type RoadmapMilestoneDoc,
  type StudentProfileDoc,
} from '../lib/firebase';
import type { NavSection } from './DashboardView';

interface RoadmapViewProps {
  profile: StudentProfileDoc;
  attempts: QuizAttemptDoc[];
  language: AppLanguage;
  onNavigate: (section: NavSection, topic?: string) => void;
}

export function RoadmapView({
  profile,
  attempts,
  language,
  onNavigate,
}: RoadmapViewProps) {
  const subject = getSubjectById(profile.selectedSubjectId);
  const [milestones, setMilestones] = useState<RoadmapMilestoneDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadRoadmapMilestones(profile.uid)
      .then((rows) => {
        if (active) setMilestones(rows);
      })
      .catch(() => {
        if (active) setError('Could not load your learning roadmap.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profile.uid]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

  const stopAudio = () => {
    audioRef.current?.pause();
    audioRef.current = null;
    setSpeakingId(null);
  };

  const topicStats = useMemo(() => computeTopicMastery(attempts), [attempts]);

  const completedCount = milestones.filter((m) => m.status === 'completed').length;
  const completionPercent =
    milestones.length > 0 ? Math.round((completedCount / milestones.length) * 100) : 0;

  const handleGenerate = async () => {
    stopAudio();
    setError(null);
    setGenerating(true);
    try {
      const { phases } = await generateLearningRoadmap({
        subjectId: profile.selectedSubjectId,
        learningGoal: profile.learningGoal,
        language,
        topicStats: topicStats.slice(0, 12).map((t) => ({
          topic: t.topic,
          avgScore: t.avgScore,
          band: t.band,
        })),
      });

      // Immediately show generated phases without waiting for serial cloud writes.
      const tempDocs: RoadmapMilestoneDoc[] = phases.map((phase, idx) => ({
        id: `temp-${Date.now()}-${idx}`,
        ownerId: profile.uid,
        subjectId: profile.selectedSubjectId,
        phaseNumber: phase.phaseNumber,
        title: phase.title,
        objective: phase.objective,
        focusTopics: phase.focusTopics,
        tasks: phase.tasks,
        estimatedHours: phase.estimatedHours,
        targetMastery: phase.targetMastery,
        language,
        status: 'pending',
        createdAt: null,
        updatedAt: null,
      }));

      setMilestones((prev) =>
        [...tempDocs, ...prev].sort((a, b) => a.phaseNumber - b.phaseNumber),
      );

      // Persist all phases in parallel and swap in real Firestore IDs.
      try {
        const savedDocs = await Promise.all(
          phases.map((phase) =>
            saveRoadmapMilestone(profile.uid, {
              subjectId: profile.selectedSubjectId,
              phaseNumber: phase.phaseNumber,
              title: phase.title,
              objective: phase.objective,
              focusTopics: phase.focusTopics,
              tasks: phase.tasks,
              estimatedHours: phase.estimatedHours,
              targetMastery: phase.targetMastery,
              language,
            }),
          ),
        );
        const tempIds = new Set(tempDocs.map((d) => d.id));
        setMilestones((prev) =>
          [...savedDocs, ...prev.filter((item) => !tempIds.has(item.id))].sort(
            (a, b) => a.phaseNumber - b.phaseNumber,
          ),
        );
      } catch {
        setError('Roadmap created above, though saving to cloud history failed temporarily.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const handleListenPhase = async (m: RoadmapMilestoneDoc) => {
    if (speakingId === m.id) {
      stopAudio();
      return;
    }
    stopAudio();
    setError(null);
    setSpeakingId(m.id);
    try {
      const text = `Phase ${m.phaseNumber}: ${m.title}. ${m.objective}. Focus topics: ${m.focusTopics.join(', ')}. Tasks: ${m.tasks.slice(0, 4).join('. ')}`;
      const { audioBase64, mimeType } = await synthesizeVoice({
        text: text.slice(0, 1200),
        voice: 'Kore',
        language: m.language,
      });
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      audioRef.current = audio;
      audio.onended = () => setSpeakingId(null);
      audio.onerror = () => setSpeakingId(null);
      await audio.play();
    } catch (err) {
      setSpeakingId(null);
      setError(err instanceof Error ? err.message : 'Could not play voice readout right now.');
    }
  };

  const handleStatus = async (m: RoadmapMilestoneDoc, status: StudyPlanStatus) => {
    if (m.status === 'completed') return;
    if (m.id.startsWith('temp-')) {
      setMilestones((prev) =>
        prev.map((item) => (item.id === m.id ? { ...item, status } : item)),
      );
      return;
    }
    setBusyId(m.id);
    setError(null);
    try {
      await updateRoadmapMilestoneStatus(profile.uid, m.id, status);
      setMilestones((prev) =>
        prev.map((item) => (item.id === m.id ? { ...item, status } : item)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update milestone.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    stopAudio();
    if (id.startsWith('temp-')) {
      setMilestones((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    setBusyId(id);
    try {
      await deleteRoadmapMilestone(profile.uid, id);
      setMilestones((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError('Could not remove milestone.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Personalized Learning Roadmap
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            A 4-phase adaptive path in {subject.name} built from your quiz scores—with voice walkthroughs and syllabus upload support.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('documents')}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:border-indigo-300 hover:text-indigo-700 cursor-pointer whitespace-nowrap"
          >
            <FileUp className="w-4 h-4" />
            Upload Syllabus
          </button>

          <button
            type="button"
            onClick={() => void handleGenerate()}
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl study-gradient-bg text-white text-sm font-semibold shadow-md shadow-indigo-600/20 hover:opacity-95 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Building Roadmap...
              </>
            ) : (
              <>
                <MapIcon className="w-4 h-4" />
                Create 4-Phase Roadmap
              </>
            )}
          </button>
        </div>
      </div>

      {milestones.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-slate-800">Overall roadmap completion</span>
            <span className="font-mono tabular-nums font-bold text-indigo-700">
              {completedCount}/{milestones.length} phases · {completionPercent}%
            </span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <motion.div
              className="h-full study-gradient-bg"
              initial={false}
              animate={{ width: `${completionPercent}%` }}
              transition={{ duration: 0.35 }}
            />
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center text-sm text-slate-500 gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          Loading roadmap...
        </div>
      ) : milestones.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center space-y-3">
          <MapIcon className="w-8 h-8 text-indigo-300 mx-auto" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            No learning roadmap yet
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Create a personalized 4-phase study plan tailored to your {subject.name} goal, or upload a syllabus PDF to turn it directly into a roadmap.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {milestones.map((m, idx) => {
            const isDone = m.status === 'completed';
            const firstTopic = m.focusTopics[0] || subject.topics[0];
            const isSpeaking = speakingId === m.id;
            return (
              <motion.article
                key={m.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className={`bg-white border rounded-2xl p-6 space-y-4 ${
                  isDone ? 'border-emerald-200 bg-emerald-50/15' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <div
                      className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center font-display font-bold text-sm tabular-nums ${
                        isDone
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'study-gradient-bg text-white'
                      }`}
                    >
                      P{m.phaseNumber}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 tabular-nums">
                        {getSubjectById(m.subjectId).name} · {m.estimatedHours} hrs · Target {m.targetMastery}% ·{' '}
                        {m.language === 'te' ? 'తెలుగు' : 'EN'}
                      </p>
                      <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                        {m.title}
                      </h3>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">{m.objective}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={busyId === m.id}
                    onClick={() => void handleDelete(m.id)}
                    aria-label="Delete roadmap milestone"
                    className="text-slate-400 hover:text-rose-600 cursor-pointer p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-2">
                  <div className="md:col-span-5">
                    <p className="text-xs font-semibold text-slate-500 mb-1.5">Focus topics</p>
                    <p className="text-sm font-medium text-indigo-700 leading-relaxed">
                      {m.focusTopics.join(' · ')}
                    </p>
                  </div>
                  <div className="md:col-span-7">
                    <p className="text-xs font-semibold text-slate-500 mb-1.5">Action checklist</p>
                    <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                      {m.tasks.map((task, tIdx) => (
                        <li key={tIdx}>{task}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleListenPhase(m)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer whitespace-nowrap"
                    >
                      {isSpeaking ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          Listen
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('visual', firstTopic)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Learn visually
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('tutor', firstTopic)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 cursor-pointer whitespace-nowrap"
                    >
                      <MessageSquareText className="w-3.5 h-3.5" />
                      Ask assistant
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('quiz', firstTopic)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 cursor-pointer whitespace-nowrap"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      Practice quiz
                    </button>
                  </div>

                  {isDone ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Phase completed
                    </span>
                  ) : (
                    <div className="flex items-center gap-2">
                      {m.status === 'pending' && (
                        <button
                          type="button"
                          disabled={busyId === m.id}
                          onClick={() => void handleStatus(m, 'in_progress')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          Start phase
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === m.id}
                        onClick={() => void handleStatus(m, 'completed')}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark complete
                      </button>
                    </div>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
