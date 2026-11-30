import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { attemptService } from '../services/attemptService';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/formatters';

export function AttemptEvaluationPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [grades, setGrades] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    attemptService
      .getEvaluationDetail(attemptId)
      .then((res) => {
        setData(res);
        const initial = {};
        for (const item of res.items || []) {
          if (item.type === 'short_answer') {
            initial[item.question_id] = {
              marksAwarded: item.marks_awarded ?? 0,
              remarks: item.evaluator_remarks || '',
            };
          }
        }
        setGrades(initial);
      })
      .catch((err) => {
        toast.error(err.message);
        navigate('/teacher/evaluations');
      })
      .finally(() => setLoading(false));
  }, [attemptId, navigate, toast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = Object.entries(grades).map(([questionId, val]) => ({
      questionId: Number(questionId),
      marksAwarded: Number(val.marksAwarded),
      remarks: val.remarks,
    }));

    setSaving(true);
    try {
      await attemptService.submitEvaluation(attemptId, payload);
      toast.success('Evaluation saved and final result published.');
      navigate('/teacher/evaluations');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !data) {
    return (
      <SidebarLayout title="Evaluate Submission">
        <LoadingSpinner />
      </SidebarLayout>
    );
  }

  const { attempt, items } = data;
  const subjectiveItems = items.filter((i) => i.type === 'short_answer');
  const objectiveItems = items.filter((i) => i.type !== 'short_answer');

  return (
    <SidebarLayout
      title={`Evaluate: ${attempt.student_name}`}
      subtitle={`${attempt.exam_title} · Submitted ${formatDateTime(attempt.submitted_at)}`}
      actions={
        <Link
          to="/teacher/evaluations"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D4CA] bg-white px-3.5 py-2 text-sm font-medium hover:bg-[#FAF9F6]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Queue
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 rounded-xl border border-[#E2DFD7] bg-white p-5 sm:grid-cols-4">
          <div>
            <p className="text-xs text-[#5A6572]">Candidate</p>
            <p className="mt-0.5 font-semibold">{attempt.student_name}</p>
            <p className="font-mono text-xs text-[#5A6572]">
              {attempt.student_roll_number || attempt.student_email}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6572]">Objective Auto-Score</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-[#1D4E4E]">
              {attempt.objective_score}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6572]">Current Total</p>
            <p className="mt-0.5 font-mono text-lg font-bold">
              {attempt.total_score} / {attempt.total_marks}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6572]">Status</p>
            <div className="mt-1">
              <StatusBadge value={attempt.status} />
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <h2 className="text-base font-semibold">
            Subjective Responses ({subjectiveItems.length})
          </h2>

          {subjectiveItems.length === 0 ? (
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-5 text-sm text-[#5A6572]">
              This exam contains only objective questions and was auto-evaluated completely.
            </div>
          ) : (
            subjectiveItems.map((item) => {
              const entry = grades[item.question_id] || { marksAwarded: 0, remarks: '' };
              return (
                <div
                  key={item.question_id}
                  className="rounded-xl border border-[#E2DFD7] bg-white p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-[#EAE7DF] px-2.5 py-0.5 font-mono text-xs font-semibold">
                      Q{item.sort_order} · Max {item.max_marks} marks
                    </span>
                    <span className="text-xs text-[#5A6572]">{item.topic}</span>
                  </div>

                  <p className="text-sm font-semibold text-[#16202A]">{item.prompt}</p>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-3.5">
                      <p className="text-xs font-semibold text-[#5A6572]">Student Response</p>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm text-[#16202A]">
                        {item.response || <span className="italic text-[#5A6572]">No response</span>}
                      </p>
                    </div>
                    <div className="rounded-lg border border-teal-200 bg-teal-50/60 p-3.5">
                      <p className="text-xs font-semibold text-[#1D4E4E]">Model Key / Rubric</p>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm text-[#16202A]">
                        {item.correct_answer || 'No model answer stored.'}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 border-t border-[#E2DFD7] pt-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#16202A]">
                        Marks Awarded (0 – {item.max_marks})
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max={item.max_marks}
                        value={entry.marksAwarded}
                        onChange={(e) =>
                          setGrades((prev) => ({
                            ...prev,
                            [item.question_id]: { ...entry, marksAwarded: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 font-mono text-sm outline-none focus:border-[#1D4E4E]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#16202A]">
                        Faculty Remarks (visible to student)
                      </label>
                      <input
                        type="text"
                        value={entry.remarks}
                        onChange={(e) =>
                          setGrades((prev) => ({
                            ...prev,
                            [item.question_id]: { ...entry, remarks: e.target.value },
                          }))
                        }
                        placeholder="Feedback on completeness or accuracy..."
                        className="mt-1 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {subjectiveItems.length > 0 && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#1D4E4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#163D3D] disabled:opacity-50"
              >
                {saving ? 'Finalizing...' : 'Save Grades & Publish Result'}
              </button>
            </div>
          )}
        </form>

        {objectiveItems.length > 0 && (
          <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
            <h3 className="text-sm font-semibold text-[#16202A]">
              Auto-Graded Objective Section ({objectiveItems.length} items)
            </h3>
            <div className="mt-3 divide-y divide-[#E2DFD7]">
              {objectiveItems.map((item) => (
                <div key={item.question_id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0 flex-1">
                    <span className="font-mono font-semibold">Q{item.sort_order}. </span>
                    <span className="text-[#16202A]">{item.prompt}</span>
                    <p className="mt-0.5 text-[#5A6572]">
                      Selected: <span className="font-medium">{item.response || '—'}</span> · Key:{' '}
                      <span className="font-medium text-[#1D4E4E]">{item.correct_answer}</span>
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 font-mono font-semibold ${
                      item.marks_awarded > 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {item.marks_awarded > 0 ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    {item.marks_awarded} / {item.max_marks}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
