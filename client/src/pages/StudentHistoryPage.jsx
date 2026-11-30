import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';
import { StatusBadge } from '../components/StatusBadge';
import { attemptService } from '../services/attemptService';
import { formatDateTime } from '../utils/formatters';

export function StudentHistoryPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    attemptService
      .getMyHistory()
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <SidebarLayout
      title="Result History"
      subtitle="Review your submitted assessments, scores, and faculty feedback."
    >
      {loading ? (
        <LoadingSpinner />
      ) : !data || data.attempts.length === 0 ? (
        <EmptyState
          icon={History}
          title="No completed assessments yet"
          description="Once you submit an exam, your score breakdown and answer key will appear here."
          action={
            <Link
              to="/student"
              className="rounded-lg bg-[#1D4E4E] px-4 py-2 text-sm font-semibold text-white"
            >
              Browse Active Exams
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-4">
              <p className="text-xs text-[#5A6572]">Completed Exams</p>
              <p className="mt-1 font-mono text-2xl font-bold">{data.summary.total_attempts}</p>
            </div>
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-4">
              <p className="text-xs text-[#5A6572]">Average Percentage</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#1D4E4E]">
                {data.summary.avg_percentage}%
              </p>
            </div>
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-4">
              <p className="text-xs text-[#5A6572]">Best Score</p>
              <p className="mt-1 font-mono text-2xl font-bold">{data.summary.best_percentage}%</p>
            </div>
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-4">
              <p className="text-xs text-[#5A6572]">Exams Passed</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
                {data.summary.passed_count}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E2DFD7] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2DFD7] bg-[#FAF9F6] text-xs uppercase text-[#5A6572]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Assessment</th>
                  <th className="px-4 py-3 font-semibold">Submitted</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Score</th>
                  <th className="px-4 py-3 font-semibold">Percentage</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DFD7]">
                {data.attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#16202A]">{a.exam_title}</p>
                      <p className="text-xs text-[#5A6572]">{a.exam_subject}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#5A6572]">
                      {formatDateTime(a.submitted_at)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={a.status} />
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold">
                      {a.total_score} / {a.total_marks}
                    </td>
                    <td className="px-4 py-3 font-mono">{a.percentage}%</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/student/attempts/${a.id}/result`}
                        className="font-semibold text-[#1D4E4E] hover:underline"
                      >
                        View Sheet &rarr;
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </SidebarLayout>
  );
}
