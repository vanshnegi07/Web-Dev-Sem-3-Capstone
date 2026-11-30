import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FilePlus2, ClipboardCheck, Globe, EyeOff, Trash2, Edit3 } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ConfirmModal } from '../components/ConfirmModal';
import { examService } from '../services/examService';
import { questionService } from '../services/questionService';
import { attemptService } from '../services/attemptService';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/formatters';

export function TeacherDashboard() {
  const toast = useToast();
  const [exams, setExams] = useState([]);
  const [questionCount, setQuestionCount] = useState(0);
  const [pendingEvalCount, setPendingEvalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [examRes, qRes, evalRes] = await Promise.all([
        examService.list(),
        questionService.list({ limit: 1 }),
        attemptService.getEvaluationQueue({ status: 'submitted' }),
      ]);
      setExams(examRes.exams || []);
      setQuestionCount(qRes.total || 0);
      setPendingEvalCount((evalRes.attempts || []).length);
    } catch (err) {
      toast.error(err.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const togglePublish = async (exam) => {
    const nextStatus = exam.status === 'published' ? 'draft' : 'published';
    try {
      await examService.updateStatus(exam.id, nextStatus);
      toast.success(
        nextStatus === 'published' ? 'Exam published to assigned batches.' : 'Exam moved to draft.'
      );
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await examService.remove(deleteTarget.id);
      toast.success('Exam deleted.');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SidebarLayout
      title="Faculty Assessment Desk"
      subtitle="Manage question bank items, scheduled exams, and pending evaluations."
      actions={
        <>
          <Link
            to="/teacher/questions/new"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D4CA] bg-white px-3.5 py-2 text-sm font-medium hover:bg-[#FAF9F6]"
          >
            <BookOpen className="h-4 w-4" />
            Add Question
          </Link>
          <Link
            to="/teacher/exams/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163D3D]"
          >
            <FilePlus2 className="h-4 w-4" />
            Create Exam
          </Link>
        </>
      }
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-[#5A6572]">
                Question Bank Items
              </p>
              <p className="mt-1 font-mono text-2xl font-bold">{questionCount}</p>
              <Link
                to="/teacher/questions"
                className="mt-2 inline-block text-xs font-semibold text-[#1D4E4E] hover:underline"
              >
                Open Question Bank &rarr;
              </Link>
            </div>
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-[#5A6572]">
                Published Exams
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#1D4E4E]">
                {exams.filter((e) => e.status === 'published').length}
              </p>
              <Link
                to="/teacher/reports"
                className="mt-2 inline-block text-xs font-semibold text-[#1D4E4E] hover:underline"
              >
                View Analytics &rarr;
              </Link>
            </div>
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-[#5A6572]">
                Pending Subjective Reviews
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-700">{pendingEvalCount}</p>
              <Link
                to="/teacher/evaluations"
                className="mt-2 inline-block text-xs font-semibold text-[#1D4E4E] hover:underline"
              >
                Open Evaluation Queue &rarr;
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2DFD7] bg-white">
            <div className="flex items-center justify-between border-b border-[#E2DFD7] px-5 py-4">
              <h2 className="text-base font-semibold">Examinations</h2>
              <span className="text-xs text-[#5A6572]">{exams.length} total</span>
            </div>

            <div className="divide-y divide-[#E2DFD7]">
              {exams.map((exam) => (
                <div
                  key={exam.id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-[#16202A]">{exam.title}</h3>
                      <StatusBadge value={exam.status} />
                      {exam.status === 'published' && <StatusBadge value={exam.schedule_state} />}
                    </div>
                    <p className="mt-1 text-xs text-[#5A6572]">
                      {exam.subject} · {exam.question_count} questions · {exam.total_marks} marks ·{' '}
                      {exam.duration_minutes} mins · {exam.attempt_count} attempt(s)
                      {exam.pending_evaluation_count > 0 && (
                        <span className="ml-2 font-semibold text-amber-700">
                          ({exam.pending_evaluation_count} pending review)
                        </span>
                      )}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#5A6572]">
                      Window: {formatDateTime(exam.starts_at)} – {formatDateTime(exam.ends_at)} ·
                      Batches: {exam.assigned_groups?.map((g) => g.code).join(', ') || 'None'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => togglePublish(exam)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D8D4CA] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium hover:bg-[#EAE7DF]"
                    >
                      {exam.status === 'published' ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Unpublish
                        </>
                      ) : (
                        <>
                          <Globe className="h-3.5 w-3.5" /> Publish
                        </>
                      )}
                    </button>

                    <Link
                      to={`/teacher/exams/${exam.id}/edit`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D8D4CA] bg-white px-3 py-1.5 text-xs font-medium hover:bg-[#FAF9F6]"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </Link>

                    <Link
                      to={`/teacher/evaluations?examId=${exam.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D8D4CA] bg-white px-3 py-1.5 text-xs font-medium hover:bg-[#FAF9F6]"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" /> Attempts
                    </Link>

                    {exam.attempt_count === 0 && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(exam)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        variant="danger"
        title="Delete Examination?"
        message={`Delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Exam"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </SidebarLayout>
  );
}
