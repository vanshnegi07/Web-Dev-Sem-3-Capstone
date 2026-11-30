import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, AlertCircle, PlayCircle } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { examService } from '../services/examService';
import { formatDateTime } from '../utils/formatters';

export function ExamInstructionsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    examService
      .getOne(id)
      .then((res) => setExam(res.exam))
      .catch(() => setExam(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <SidebarLayout title="Exam Instructions">
        <LoadingSpinner />
      </SidebarLayout>
    );
  }

  if (!exam) {
    return (
      <SidebarLayout title="Exam Not Found">
        <div className="rounded-xl border border-[#E2DFD7] bg-white p-6">
          <p className="text-sm text-[#5A6572]">
            This assessment could not be loaded or is not assigned to your batch.
          </p>
          <Link to="/student" className="mt-4 inline-block text-sm font-semibold text-[#1D4E4E]">
            &larr; Back to My Exams
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  const canBegin =
    (exam.schedule_state === 'active' && !exam.my_attempt) ||
    exam.my_attempt?.status === 'in_progress';

  return (
    <SidebarLayout
      title={exam.title}
      subtitle={`${exam.subject} · Faculty: ${exam.creator_name}`}
      actions={
        <Link
          to="/student"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D4CA] bg-white px-3.5 py-2 text-sm font-medium hover:bg-[#FAF9F6]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
      }
    >
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="rounded-xl border border-[#E2DFD7] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DFD7] pb-4">
            <h2 className="text-base font-semibold">Assessment Specifications</h2>
            <StatusBadge value={exam.schedule_state} />
          </div>

          {exam.description && (
            <p className="mt-4 text-sm text-[#5A6572]">{exam.description}</p>
          )}

          <dl className="mt-5 grid gap-4 rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-4 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-[#5A6572]">Duration</dt>
              <dd className="mt-0.5 flex items-center gap-1 font-mono text-sm font-semibold">
                <Clock className="h-3.5 w-3.5 text-[#1D4E4E]" />
                {exam.duration_minutes} mins
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A6572]">Total Questions</dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold">{exam.question_count}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A6572]">Max / Passing Marks</dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold">
                {exam.total_marks} / {exam.passing_marks}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A6572]">Negative Marking</dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold">
                {exam.negative_marking_enabled ? `-${exam.negative_mark_per_wrong} / wrong` : 'None'}
              </dd>
            </div>
          </dl>

          <div className="mt-4 text-xs text-[#5A6572]">
            Exam Window: <span className="font-mono">{formatDateTime(exam.starts_at)}</span> to{' '}
            <span className="font-mono">{formatDateTime(exam.ends_at)}</span>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2DFD7] bg-white p-6">
          <h2 className="text-base font-semibold">Candidate Instructions</h2>
          <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-relaxed text-[#334155]">
            {exam.instructions}
          </pre>

          {exam.schedule_state === 'upcoming' && (
            <div className="mt-5 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <AlertCircle className="h-4 w-4 shrink-0" />
              This exam is scheduled for {formatDateTime(exam.starts_at)} and cannot be started yet.
            </div>
          )}

          {exam.my_attempt && exam.my_attempt.status !== 'in_progress' && (
            <div className="mt-5 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <span>You have already submitted this assessment.</span>
              <Link
                to={`/student/attempts/${exam.my_attempt.id}/result`}
                className="font-semibold underline"
              >
                View Result &rarr;
              </Link>
            </div>
          )}

          {canBegin && (
            <div className="mt-6 border-t border-[#E2DFD7] pt-5">
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#16202A]">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-[#D8D4CA] accent-[#1D4E4E]"
                />
                <span>
                  I have read the instructions and understand that the timer continues on the server
                  once started.
                </span>
              </label>

              <button
                type="button"
                disabled={!acknowledged}
                onClick={() => navigate(`/student/exams/${exam.id}/attempt`)}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1D4E4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#163D3D] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <PlayCircle className="h-4 w-4" />
                {exam.my_attempt?.status === 'in_progress'
                  ? 'Resume Live Assessment'
                  : 'Begin Timed Assessment'}
              </button>
            </div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
