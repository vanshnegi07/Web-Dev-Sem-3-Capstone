import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Printer, ArrowLeft, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { attemptService } from '../services/attemptService';
import { useAuth } from '../context/AuthContext';
import { formatDateTime, questionTypeLabel } from '../utils/formatters';

export function ResultDetailPage() {
  const { attemptId } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    attemptService
      .getResult(attemptId)
      .then((res) => setData(res))
      .catch((err) => setError(err.message || 'Unable to load result.'))
      .finally(() => setLoading(false));
  }, [attemptId]);

  const backPath = user?.role === 'student' ? '/student/history' : '/teacher/evaluations';

  if (loading) {
    return (
      <SidebarLayout title="Assessment Result Sheet">
        <LoadingSpinner />
      </SidebarLayout>
    );
  }

  if (error || !data) {
    return (
      <SidebarLayout title="Result Unavailable">
        <div className="rounded-xl border border-[#E2DFD7] bg-white p-6">
          <p className="text-sm text-red-700">{error || 'Result not found.'}</p>
          <Link to={backPath} className="mt-4 inline-block text-sm font-semibold text-[#1D4E4E]">
            &larr; Go Back
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  const { attempt, items } = data;

  return (
    <SidebarLayout
      title={attempt.exam_title}
      subtitle={`Result sheet for ${attempt.student_name}${attempt.student_roll_number ? ` (${attempt.student_roll_number})` : ''}`}
      actions={
        <>
          <Link
            to={backPath}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D4CA] bg-white px-3.5 py-2 text-sm font-medium hover:bg-[#FAF9F6]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163D3D]"
          >
            <Printer className="h-4 w-4" />
            Print Result Sheet
          </button>
        </>
      }
    >
      <div className="print-sheet space-y-6">
        <div className="rounded-xl border border-[#E2DFD7] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2DFD7] pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5A6572]">
                EvalDesk Official Transcript Summary
              </p>
              <h2 className="mt-1 text-xl font-bold">{attempt.exam_title}</h2>
              <p className="text-sm text-[#5A6572]">
                {attempt.exam_subject} · Candidate: {attempt.student_name}{' '}
                {attempt.class_group_code ? `(${attempt.class_group_code})` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge value={attempt.status} />
              {attempt.status === 'evaluated' && (
                <StatusBadge
                  value={attempt.passed ? 'passed' : 'hard'}
                  label={attempt.passed ? 'Passed' : 'Below Passing'}
                />
              )}
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-4">
            <div className="rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-3.5">
              <p className="text-xs text-[#5A6572]">Final Score</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#1D4E4E]">
                {attempt.total_score} / {attempt.total_marks}
              </p>
            </div>
            <div className="rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-3.5">
              <p className="text-xs text-[#5A6572]">Percentage</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#16202A]">
                {attempt.percentage}%
              </p>
            </div>
            <div className="rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-3.5">
              <p className="text-xs text-[#5A6572]">Objective / Subjective</p>
              <p className="mt-1 font-mono text-lg font-bold text-[#16202A]">
                {attempt.objective_score} / {attempt.subjective_score}
              </p>
            </div>
            <div className="rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-3.5">
              <p className="text-xs text-[#5A6572]">Submitted On</p>
              <p className="mt-1 font-mono text-xs font-medium text-[#16202A]">
                {formatDateTime(attempt.submitted_at)}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {items.map((item) => {
            const pending = item.type === 'short_answer' && item.is_correct === null;
            return (
              <div
                key={item.question_id}
                className="rounded-xl border border-[#E2DFD7] bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#EAE7DF] px-2 py-0.5 font-mono text-xs font-semibold">
                      Q{item.sort_order}
                    </span>
                    <span className="text-xs font-medium text-[#5A6572]">
                      {questionTypeLabel(item.type)} · {item.topic}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-xs font-semibold">
                    {pending ? (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <Clock className="h-3.5 w-3.5" /> Pending Faculty Review
                      </span>
                    ) : item.marks_awarded > 0 ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        +{item.marks_awarded} / {item.max_marks}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-700">
                        <XCircle className="h-3.5 w-3.5" />
                        {item.marks_awarded} / {item.max_marks}
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-sm font-medium text-[#16202A]">{item.prompt}</p>

                <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-3">
                    <p className="font-semibold text-[#5A6572]">Your Response</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-[#16202A]">
                      {item.response || <span className="italic text-[#5A6572]">No answer</span>}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-3">
                    <p className="font-semibold text-[#5A6572]">
                      {item.type === 'short_answer' ? 'Model Key / Rubric' : 'Correct Answer'}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-[#1D4E4E]">
                      {item.correct_answer || '—'}
                    </p>
                  </div>
                </div>

                {item.explanation && (
                  <p className="mt-3 text-xs text-[#5A6572]">
                    <span className="font-semibold text-[#16202A]">Explanation:</span>{' '}
                    {item.explanation}
                  </p>
                )}

                {item.evaluator_remarks && (
                  <div className="mt-2.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-950">
                    <span className="font-semibold">Faculty Remarks:</span>{' '}
                    {item.evaluator_remarks}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </SidebarLayout>
  );
}
