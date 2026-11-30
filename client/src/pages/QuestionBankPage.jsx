import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Edit3, Trash2, BookOpen } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';
import { Pagination } from '../components/Pagination';
import { ConfirmModal } from '../components/ConfirmModal';
import { questionService } from '../services/questionService';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';

export function QuestionBankPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 260);
  const [subject, setSubject] = useState('');
  const [type, setType] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState({ items: [], total: 0, totalPages: 1, subjects: [] });
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const res = await questionService.list({
        search: debouncedSearch,
        subject,
        type,
        difficulty,
        page,
        limit: 8,
      });
      setData(res);
    } catch (err) {
      toast.error(err.message || 'Failed to load questions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, [debouncedSearch, subject, type, difficulty, page]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await questionService.remove(deleteTarget.id);
      toast.success('Question deleted from bank.');
      setDeleteTarget(null);
      loadQuestions();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SidebarLayout
      title="Question Bank"
      subtitle={`${data.total} curated questions across subjects and difficulty tiers`}
      actions={
        <Link
          to="/teacher/questions/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163D3D]"
        >
          <Plus className="h-4 w-4" />
          New Question
        </Link>
      }
    >
      <div className="mb-5 grid gap-3 rounded-xl border border-[#E2DFD7] bg-white p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#5A6572]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search prompt or topic..."
            className="w-full rounded-lg border border-[#D8D4CA] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1D4E4E]"
          />
        </div>

        <select
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
        >
          <option value="">All Subjects</option>
          {data.subjects.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
        >
          <option value="">All Types</option>
          <option value="mcq">Multiple Choice (MCQ)</option>
          <option value="true_false">True / False</option>
          <option value="short_answer">Short Answer</option>
        </select>

        <select
          value={difficulty}
          onChange={(e) => {
            setDifficulty(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
        >
          <option value="">All Difficulties</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No matching questions"
          description="Try clearing filters or create a new question for your exam bank."
        />
      ) : (
        <div className="space-y-3">
          {data.items.map((q) => (
            <div key={q.id} className="rounded-xl border border-[#E2DFD7] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#EAE7DF] px-2 py-0.5 font-mono text-xs font-semibold">
                    #{q.id}
                  </span>
                  <span className="text-xs font-semibold text-[#1D4E4E]">{q.subject}</span>
                  <span className="text-xs text-[#5A6572]">· {q.topic}</span>
                  <StatusBadge value={q.type} />
                  <StatusBadge value={q.difficulty} />
                  <span className="font-mono text-xs font-semibold text-[#16202A]">
                    {q.marks}m
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/teacher/questions/${q.id}/edit`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D8D4CA] bg-white px-3 py-1.5 text-xs font-medium hover:bg-[#FAF9F6]"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(q)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <p className="mt-3 text-sm font-medium text-[#16202A]">{q.prompt}</p>

              {q.type === 'mcq' && q.options?.length > 0 && (
                <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                  {q.options.map((opt) => (
                    <div
                      key={opt}
                      className={`rounded border px-3 py-1.5 text-xs ${
                        opt === q.correct_answer
                          ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-900'
                          : 'border-[#E2DFD7] bg-[#FAF9F6] text-[#5A6572]'
                      }`}
                    >
                      {opt}
                    </div>
                  ))}
                </div>
              )}

              {q.type !== 'mcq' && q.correct_answer && (
                <p className="mt-2.5 text-xs text-[#5A6572]">
                  <span className="font-semibold text-[#1D4E4E]">Answer Key:</span>{' '}
                  {q.correct_answer}
                </p>
              )}
            </div>
          ))}

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            onPageChange={(nextPage) => setPage(nextPage)}
          />
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        variant="danger"
        title="Delete Question?"
        message="Questions already attached to existing exams cannot be deleted."
        confirmLabel="Delete Question"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </SidebarLayout>
  );
}
