import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, BarChart3 } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';
import { StatusBadge } from '../components/StatusBadge';
import { AnalyticsBarChart } from '../components/AnalyticsBarChart';
import { examService } from '../services/examService';
import { attemptService } from '../services/attemptService';
import { useToast } from '../context/ToastContext';

export function TeacherReportsPage() {
  const toast = useToast();
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    examService
      .list()
      .then((res) => {
        const list = res.exams || [];
        setExams(list);
        const preferred = list.find((e) => e.attempt_count > 0) || list[0];
        if (preferred) setSelectedExamId(String(preferred.id));
        else setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedExamId) return;
    setLoading(true);
    attemptService
      .getExamAnalytics(selectedExamId)
      .then((res) => setAnalytics(res))
      .catch((err) => {
        toast.error(err.message);
        setAnalytics(null);
      })
      .finally(() => setLoading(false));
  }, [selectedExamId, toast]);

  const handleDownloadCsv = async () => {
    if (!analytics) return;
    try {
      await attemptService.downloadExamCsv(
        selectedExamId,
        `exam-${selectedExamId}-results.csv`
      );
      toast.success('CSV result summary downloaded.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <SidebarLayout
      title="Exam Reports & Analytics"
      subtitle="Inspect score distributions, question-level accuracy, and export CSV mark sheets."
      actions={
        analytics && (
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163D3D]"
          >
            <Download className="h-4 w-4" />
            Export CSV Summary
          </button>
        )
      }
    >
      <div className="mb-6 rounded-xl border border-[#E2DFD7] bg-white p-4">
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6572]">
          Select Assessment
        </label>
        <select
          value={selectedExamId}
          onChange={(e) => setSelectedExamId(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm outline-none focus:border-[#1D4E4E] sm:max-w-lg"
        >
          {exams.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.title} ({ex.attempt_count} attempts)
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : !analytics ? (
        <EmptyState
          icon={BarChart3}
          title="No analytics available"
          description="Select an exam to view performance metrics."
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-4">
              <p className="text-xs text-[#5A6572]">Total Submissions</p>
              <p className="mt-1 font-mono text-2xl font-bold">
                {analytics.summary.total_attempts}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-4">
              <p className="text-xs text-[#5A6572]">Average Score</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#1D4E4E]">
                {analytics.summary.avg_score} / {analytics.exam.total_marks}
              </p>
              <p className="font-mono text-xs text-[#5A6572]">
                ({analytics.summary.avg_percentage}%)
              </p>
            </div>
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-4">
              <p className="text-xs text-[#5A6572]">Highest / Lowest</p>
              <p className="mt-1 font-mono text-2xl font-bold">
                {analytics.summary.highest_score} / {analytics.summary.lowest_score}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-4">
              <p className="text-xs text-[#5A6572]">Pass Rate</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
                {analytics.summary.pass_rate_pct}%
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2DFD7] bg-white p-6">
            <h2 className="mb-4 text-base font-semibold">Question-Wise Performance</h2>
            <AnalyticsBarChart items={analytics.question_analysis} />
          </div>

          <div className="rounded-xl border border-[#E2DFD7] bg-white">
            <div className="border-b border-[#E2DFD7] px-5 py-4">
              <h2 className="text-base font-semibold">Candidate Scoreboard</h2>
            </div>
            {analytics.attempts.length === 0 ? (
              <p className="p-6 text-sm text-[#5A6572]">
                No students have submitted this exam yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E2DFD7] bg-[#FAF9F6] text-xs uppercase text-[#5A6572]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Candidate</th>
                      <th className="px-4 py-3 font-semibold">Batch</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Score</th>
                      <th className="px-4 py-3 font-semibold">%</th>
                      <th className="px-4 py-3 font-semibold text-right">Sheet</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2DFD7]">
                    {analytics.attempts.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium">{a.student_name}</p>
                          <p className="font-mono text-xs text-[#5A6572]">{a.roll_number || '—'}</p>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">{a.class_group_code || '—'}</td>
                        <td className="px-4 py-3">
                          <StatusBadge value={a.status} />
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold">
                          {a.total_score} / {analytics.exam.total_marks}
                        </td>
                        <td className="px-4 py-3 font-mono">{a.percentage}%</td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/teacher/attempts/${a.id}/evaluate`}
                            className="font-semibold text-[#1D4E4E] hover:underline"
                          >
                            Open &rarr;
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </SidebarLayout>
  );
}
