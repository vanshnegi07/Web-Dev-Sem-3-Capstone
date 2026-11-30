import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ClipboardCheck } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';
import { attemptService } from '../services/attemptService';
import { examService } from '../services/examService';
import { formatDateTime } from '../utils/formatters';

export function EvaluationQueuePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [examId, setExamId] = useState(searchParams.get('examId') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [exams, setExams] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    examService.list().then((res) => setExams(res.exams || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    attemptService
      .getEvaluationQueue({ examId, status })
      .then((res) => setAttempts(res.attempts || []))
      .catch(() => setAttempts([]))
      .finally(() => setLoading(false));
  }, [examId, status]);

  const updateFilters = (nextExamId, nextStatus) => {
    setExamId(nextExamId);
    setStatus(nextStatus);
    const params = {};
    if (nextExamId) params.examId = nextExamId;
    if (nextStatus) params.status = nextStatus;
    setSearchParams(params);
  };

  return (
    <SidebarLayout
      title="Evaluation & Grading Queue"
      subtitle="Objective responses are auto-graded; review and score short-answer submissions here."
    >
      <div className="mb-5 grid gap-3 rounded-xl border border-[#E2DFD7] bg-white p-4 sm:grid-cols-2">
        <select
          value={examId}
          onChange={(e) => updateFilters(e.target.value, status)}
          className="rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
        >
          <option value="">All Examinations</option>
          {exams.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.title}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => updateFilters(examId, e.target.value)}
          className="rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
        >
          <option value="">All Submissions</option>
          <option value="submitted">Pending Subjective Review</option>
          <option value="evaluated">Evaluated</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : attempts.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No submissions match these filters"
          description="Submitted student attempts will appear here automatically."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E2DFD7] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E2DFD7] bg-[#FAF9F6] text-xs uppercase text-[#5A6572]">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Assessment</th>
                <th className="px-4 py-3 font-semibold">Submitted</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Score</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DFD7]">
              {attempts.map((a) => (
                <tr key={a.id} className="hover:bg-[#FAF9F6]">
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#16202A]">{a.student_name}</p>
                    <p className="font-mono text-xs text-[#5A6572]">
                      {a.class_group_code || '—'} · {a.student_roll_number || a.student_email}
                    </p>
                  </td>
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
                    {a.total_score} / {a.total_marks} ({a.percentage}%)
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/teacher/attempts/${a.id}/evaluate`}
                      className={`inline-block rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        a.status === 'submitted'
                          ? 'bg-[#1D4E4E] text-white hover:bg-[#163D3D]'
                          : 'border border-[#D8D4CA] bg-white text-[#16202A] hover:bg-[#FAF9F6]'
                      }`}
                    >
                      {a.status === 'submitted' ? 'Grade Now' : 'Review / Edit'}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SidebarLayout>
  );
}
