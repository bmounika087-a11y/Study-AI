import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import {
  computeTopicMastery,
  getScoreMood,
  getSubjectById,
  type AppLanguage,
} from '../shared/catalog';
import { getMasteryLabel } from '../shared/i18n';
import { loadTeacherReports, type TeacherStudentReport } from '../lib/firebase';

interface TeacherDashboardViewProps {
  language: AppLanguage;
}

export function TeacherDashboardView({ language }: TeacherDashboardViewProps) {
  const [reports, setReports] = useState<TeacherStudentReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);

  const fetchAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loadTeacherReports();
      setReports(data);
      if (data.length > 0 && (!selectedUid || !data.some((r) => r.profile.uid === selectedUid))) {
        setSelectedUid(data[0].profile.uid);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? 'Could not load student reports. Confirm your account has teacher access.'
          : 'Could not load reports.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchAll();
  }, []);

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter(
      (r) =>
        r.profile.displayName.toLowerCase().includes(q) ||
        r.profile.email.toLowerCase().includes(q),
    );
  }, [reports, search]);

  const classStats = useMemo(() => {
    const allAttempts = reports.flatMap((r) => r.attempts);
    const totalStudents = reports.length;
    const totalAssessments = allAttempts.length;
    const avgScore =
      totalAssessments > 0
        ? Math.round(allAttempts.reduce((s, a) => s + a.scorePercent, 0) / totalAssessments)
        : 0;
    const topicRows = computeTopicMastery(allAttempts);
    const weakTopics = topicRows.filter((t) => t.band === 'weak');
    return {
      totalStudents,
      totalAssessments,
      avgScore,
      topicRows,
      weakTopics,
    };
  }, [reports]);

  const selectedReport =
    reports.find((r) => r.profile.uid === selectedUid) ?? reports[0] ?? null;

  const selectedTopicRows = useMemo(
    () => (selectedReport ? computeTopicMastery(selectedReport.attempts) : []),
    [selectedReport],
  );

  const selectedTrend = useMemo(() => {
    if (!selectedReport) return [];
    return [...selectedReport.attempts]
      .reverse()
      .slice(-10)
      .map((a, idx) => ({
        name: `Q${idx + 1}`,
        score: a.scorePercent,
        topic: a.topic,
      }));
  }, [selectedReport]);

  const handleExportCsv = () => {
    const rows = [
      ['Student Name', 'Email', 'Subject', 'Topic', 'Difficulty', 'Correct', 'Total', 'Score %'],
      ...reports.flatMap((r) =>
        r.attempts.map((a) => [
          r.profile.displayName,
          r.profile.email,
          a.subjectName,
          a.topic,
          a.difficulty,
          String(a.correctCount),
          String(a.totalQuestions),
          String(a.scorePercent),
        ]),
      ),
    ];

    const csv = rows
      .map((cols) => cols.map((c) => `"${c.replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'studyai-teacher-report.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-sm text-slate-600">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
        Loading class performance reports...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="study-hero-teacher relative overflow-hidden rounded-2xl p-6 sm:p-8 text-white shadow-lg shadow-slate-900/20 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 w-56 h-56 rounded-full bg-blue-400/20 blur-2xl"
        />
        <div className="relative z-10">
          <p className="text-xs font-semibold text-sky-200 mb-1">
            Cohort Overview & Reports
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Teacher Analytics Dashboard
          </h1>
          <p className="text-sm text-slate-200/95 mt-1">
            Live student progress, topic-wise assessment reports, and early weak-topic visibility across your cohort.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void fetchAll()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/25 bg-white/10 backdrop-blur-md text-xs font-semibold text-white hover:bg-white/20 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={classStats.totalAssessments === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-slate-900 text-xs font-bold shadow-md hover:bg-blue-50 study-btn-lift disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV Report
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Class KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Registered Students</p>
          <p className="font-display text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {classStats.totalStudents}
          </p>
        </div>
        <div className="bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Assessments</p>
          <p className="font-display text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {classStats.totalAssessments}
          </p>
        </div>
        <div className="bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Class Average Score</p>
          <p className="font-display text-3xl font-bold text-slate-900 tabular-nums mt-2 flex items-center gap-2">
            <span>{classStats.totalAssessments > 0 ? `${classStats.avgScore}%` : '—'}</span>
            {classStats.totalAssessments > 0 && (
              <span className="text-2xl" role="img" aria-label={getScoreMood(classStats.avgScore).label}>
                {getScoreMood(classStats.avgScore).emoji}
              </span>
            )}
          </p>
        </div>
        <div className="bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Weak Topics (&lt;60%)</p>
          <p className="font-display text-3xl font-bold text-rose-600 tabular-nums mt-2">
            {classStats.weakTopics.length}
          </p>
        </div>
      </div>

      {reports.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center space-y-2">
          <Users className="w-8 h-8 text-indigo-300 mx-auto" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            No student records available yet
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            As students sign in and complete quizzes, their live performance reports will appear here automatically.
          </p>
        </div>
      ) : (
        <>
          {/* Class-Wide Topic Performance Chart */}
          <div className="bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-slate-900 mb-1">
              Class-wide topic mastery
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Aggregated average scores across all submitted student quizzes
            </p>
            {classStats.topicRows.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
                No quizzes submitted across students yet.
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={classStats.topicRows.slice(0, 10)}
                    margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                  >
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
                      formatter={(value: unknown) => [`${String(value)}%`, 'Class Avg']}
                    />
                    <Bar dataKey="avgScore" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={42} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Student Roster Table */}
            <div className="lg:col-span-5 bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-slate-900">Students</h2>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter student..."
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-800 w-40 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/25"
                  />
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {filteredReports.map((report) => {
                  const avg =
                    report.attempts.length > 0
                      ? Math.round(
                          report.attempts.reduce((s, a) => s + a.scorePercent, 0) /
                            report.attempts.length,
                        )
                      : null;
                  const active = selectedReport?.profile.uid === report.profile.uid;

                  return (
                    <button
                      key={report.profile.uid}
                      type="button"
                      onClick={() => setSelectedUid(report.profile.uid)}
                      className={`w-full text-left py-3.5 px-3 rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        active ? 'bg-indigo-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {report.profile.displayName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {getSubjectById(report.profile.selectedSubjectId).name} ·{' '}
                          {report.attempts.length} quizzes
                        </p>
                      </div>
                      <span className={`font-mono tabular-nums text-sm font-bold shrink-0 inline-flex items-center gap-1 ${avg !== null ? getScoreMood(avg).textClass : 'text-slate-400'}`}>
                        {avg !== null && <span aria-hidden="true">{getScoreMood(avg).emoji}</span>}
                        {avg !== null ? `${avg}%` : '—'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Student Report Panel */}
            {selectedReport && (
              <motion.div
                key={selectedReport.profile.uid}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="lg:col-span-7 bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl p-6 space-y-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      {selectedReport.profile.displayName}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {selectedReport.profile.email} · Active subject:{' '}
                      {getSubjectById(selectedReport.profile.selectedSubjectId).name}
                    </p>
                  </div>
                  <div className="text-right text-xs text-slate-500 tabular-nums">
                    <p className="font-semibold text-slate-800">
                      {selectedReport.profile.totalStudyMinutes} min studied
                    </p>
                    <p>
                      {selectedReport.roadmaps.filter((m) => m.status === 'completed').length}/
                      {selectedReport.roadmaps.length} roadmap phases done
                    </p>
                  </div>
                </div>

                {selectedTrend.length > 0 && (
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={selectedTrend} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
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
                        <Line
                          type="monotone"
                          dataKey="score"
                          stroke="#6d28d9"
                          strokeWidth={2.5}
                          dot={{ r: 3.5, fill: '#2563eb' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}

                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Topic-wise assessment report
                  </h3>
                  {selectedTopicRows.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      This student has not completed any assessments yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {selectedTopicRows.map((row) => {
                        const barColor =
                          row.band === 'weak'
                            ? 'bg-rose-500'
                            : row.band === 'average'
                              ? 'bg-amber-500'
                              : 'bg-emerald-500';
                        const textColor =
                          row.band === 'weak'
                            ? 'text-rose-700'
                            : row.band === 'average'
                              ? 'text-amber-700'
                              : 'text-emerald-700';

                        return (
                          <div key={`${row.subjectId}-${row.topic}`} className="space-y-1">
                            <div className="flex items-center justify-between text-xs gap-2">
                              <span className="font-semibold text-slate-800 truncate">
                                {row.topic}{' '}
                                <span className="font-normal text-slate-500">
                                  ({row.subjectName})
                                </span>
                              </span>
                              <span className={`font-semibold whitespace-nowrap tabular-nums inline-flex items-center gap-1 ${textColor}`}>
                                <span aria-hidden="true">{getScoreMood(row.avgScore).emoji}</span>
                                {row.band === 'weak' && <AlertTriangle className="w-3.5 h-3.5" />}
                                {row.band === 'strong' && <CheckCircle2 className="w-3.5 h-3.5" />}
                                {getMasteryLabel(row.band, language)} · {row.avgScore}%
                              </span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${barColor}`}
                                style={{ width: `${row.avgScore}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
