import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { examService } from '../services/examService';
import { questionService } from '../services/questionService';
import { authService } from '../services/authService';
import { useToast } from '../context/ToastContext';
import { toLocalDateTimeInput } from '../utils/formatters';

function defaultWindow() {
  const start = new Date(Date.now() + 30 * 60 * 1000);
  const end = new Date(Date.now() + 7 * 24 * 3600 * 1000);
  return {
    startsAt: toLocalDateTimeInput(start.toISOString()),
    endsAt: toLocalDateTimeInput(end.toISOString()),
  };
}

export function ExamBuilderPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const defaults = defaultWindow();
  const [form, setForm] = useState({
    title: '',
    subject: 'Data Structures & Algorithms',
    description: '',
    instructions:
      '1. Read each question carefully.\n2. Answers auto-save as you navigate.\n3. Exam auto-submits when time expires.',
    durationMinutes: 30,
    startsAt: defaults.startsAt,
    endsAt: defaults.endsAt,
    passingMarks: 4,
    negativeMarkingEnabled: false,
    negativeMarkPerWrong: 0.5,
    status: 'draft',
  });

  const [selectedQuestions, setSelectedQuestions] = useState([]);
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [bankQuestions, setBankQuestions] = useState([]);
  const [classGroups, setClassGroups] = useState([]);
  const [bankSearch, setBankSearch] = useState('');
  const [bankSubject, setBankSubject] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      questionService.list({ limit: 100 }),
      authService.getClassGroups(),
      isEdit ? examService.getOne(id) : Promise.resolve(null),
    ])
      .then(([qRes, grpRes, examRes]) => {
        setBankQuestions(qRes.items || []);
        setClassGroups(grpRes.classGroups || []);
        if (examRes?.exam) {
          const ex = examRes.exam;
          setForm({
            title: ex.title,
            subject: ex.subject,
            description: ex.description || '',
            instructions: ex.instructions,
            durationMinutes: ex.duration_minutes,
            startsAt: toLocalDateTimeInput(ex.starts_at),
            endsAt: toLocalDateTimeInput(ex.ends_at),
            passingMarks: ex.passing_marks,
            negativeMarkingEnabled: ex.negative_marking_enabled,
            negativeMarkPerWrong: ex.negative_mark_per_wrong || 0.5,
            status: ex.status,
          });
          setSelectedQuestions(
            (ex.questions || []).map((q) => ({
              questionId: q.id,
              prompt: q.prompt,
              type: q.type,
              subject: q.subject,
              marks: q.marks,
            }))
          );
          setSelectedGroups((ex.assigned_groups || []).map((g) => g.id));
        } else if (grpRes.classGroups?.length) {
          setSelectedGroups([grpRes.classGroups[0].id]);
        }
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [id, isEdit, toast]);

  const totalMarks = selectedQuestions.reduce((sum, q) => sum + Number(q.marks || 0), 0);
  const selectedIds = new Set(selectedQuestions.map((q) => q.questionId));

  const addQuestion = (q) => {
    if (selectedIds.has(q.id)) return;
    setSelectedQuestions((prev) => [
      ...prev,
      {
        questionId: q.id,
        prompt: q.prompt,
        type: q.type,
        subject: q.subject,
        marks: q.marks,
      },
    ]);
  };

  const moveQuestion = (idx, dir) => {
    setSelectedQuestions((prev) => {
      const next = [...prev];
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= next.length) return prev;
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      return next;
    });
  };

  const toggleGroup = (gid) => {
    setSelectedGroups((prev) =>
      prev.includes(gid) ? prev.filter((item) => item !== gid) : [...prev, gid]
    );
  };

  const handleSave = async (targetStatus) => {
    if (!form.title.trim() || !form.subject.trim() || !form.instructions.trim()) {
      toast.error('Title, subject, and instructions are required.');
      return;
    }
    if (selectedQuestions.length === 0) {
      toast.error('Select at least one question from the bank.');
      return;
    }
    if (selectedGroups.length === 0) {
      toast.error('Assign the exam to at least one class/batch.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        durationMinutes: Number(form.durationMinutes),
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
        passingMarks: Number(form.passingMarks),
        negativeMarkPerWrong: form.negativeMarkingEnabled
          ? Number(form.negativeMarkPerWrong)
          : 0,
        status: targetStatus,
        questions: selectedQuestions.map((q) => ({
          questionId: q.questionId,
          marks: Number(q.marks),
        })),
        groupIds: selectedGroups,
      };

      if (isEdit) {
        await examService.update(id, payload);
        toast.success('Exam updated successfully.');
      } else {
        await examService.create(payload);
        toast.success(
          targetStatus === 'published' ? 'Exam created and published!' : 'Exam saved as draft.'
        );
      }
      navigate('/teacher');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const filteredBank = bankQuestions.filter((q) => {
    const matchSub = !bankSubject || q.subject === bankSubject;
    const term = bankSearch.trim().toLowerCase();
    const matchText =
      !term ||
      q.prompt.toLowerCase().includes(term) ||
      q.topic.toLowerCase().includes(term) ||
      q.subject.toLowerCase().includes(term);
    return matchSub && matchText;
  });

  const uniqueSubjects = [...new Set(bankQuestions.map((q) => q.subject))];

  return (
    <SidebarLayout
      title={isEdit ? `Edit Exam #${id}` : 'Exam Builder'}
      subtitle="Configure exam schedule, batch eligibility, negative marking, and question paper."
      actions={
        <Link
          to="/teacher"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D4CA] bg-white px-3.5 py-2 text-sm font-medium hover:bg-[#FAF9F6]"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
      }
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Metadata & Selected Questions */}
          <div className="space-y-6 lg:col-span-7">
            <div className="space-y-4 rounded-xl border border-[#E2DFD7] bg-white p-6">
              <h2 className="text-base font-semibold">1. Assessment Settings</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium">Exam Title</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. DSA Mid-Term Quiz"
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium">Subject</label>
                  <input
                    type="text"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium">Short Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Topics covered..."
                  className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium">Duration (mins)</label>
                  <input
                    type="number"
                    min="1"
                    max="360"
                    value={form.durationMinutes}
                    onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 font-mono text-sm outline-none focus:border-[#1D4E4E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium">Start Window</label>
                  <input
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-2.5 py-2 text-xs outline-none focus:border-[#1D4E4E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium">End Window</label>
                  <input
                    type="datetime-local"
                    value={form.endsAt}
                    onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-2.5 py-2 text-xs outline-none focus:border-[#1D4E4E]"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium">
                    Passing Marks (Total: {totalMarks})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={form.passingMarks}
                    onChange={(e) => setForm({ ...form, passingMarks: e.target.value })}
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 font-mono text-sm outline-none focus:border-[#1D4E4E]"
                  />
                </div>
                <div className="rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-3">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={form.negativeMarkingEnabled}
                      onChange={(e) =>
                        setForm({ ...form, negativeMarkingEnabled: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#1D4E4E]"
                    />
                    Enable Negative Marking
                  </label>
                  {form.negativeMarkingEnabled && (
                    <div className="mt-2 flex items-center gap-2 text-xs">
                      <span>Penalty per wrong MCQ/T-F:</span>
                      <input
                        type="number"
                        step="0.25"
                        min="0.25"
                        value={form.negativeMarkPerWrong}
                        onChange={(e) => setForm({ ...form, negativeMarkPerWrong: e.target.value })}
                        className="w-20 rounded border border-[#D8D4CA] bg-white px-2 py-1 font-mono"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium">Candidate Instructions</label>
                <textarea
                  rows={3}
                  value={form.instructions}
                  onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                />
              </div>

              <div>
                <span className="block text-sm font-medium">Assign to Class / Batches</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {classGroups.map((g) => {
                    const checked = selectedGroups.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleGroup(g.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                          checked
                            ? 'border-[#1D4E4E] bg-[#1D4E4E] text-white'
                            : 'border-[#D8D4CA] bg-[#FAF9F6] text-[#16202A]'
                        }`}
                      >
                        {g.code}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Selected Questions Order */}
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-6">
              <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-3">
                <h2 className="text-base font-semibold">
                  2. Selected Questions ({selectedQuestions.length})
                </h2>
                <span className="font-mono text-sm font-bold text-[#1D4E4E]">
                  Total: {totalMarks} marks
                </span>
              </div>

              {selectedQuestions.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#5A6572]">
                  Add questions from the bank panel on the right.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {selectedQuestions.map((q, idx) => (
                    <div
                      key={q.questionId}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#1D4E4E]">
                            Q{idx + 1}
                          </span>
                          <StatusBadge value={q.type} />
                        </div>
                        <p className="mt-1 truncate text-sm text-[#16202A]">{q.prompt}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          value={q.marks}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSelectedQuestions((prev) =>
                              prev.map((item) =>
                                item.questionId === q.questionId ? { ...item, marks: val } : item
                              )
                            );
                          }}
                          className="w-14 rounded border border-[#D8D4CA] bg-white px-2 py-1 text-center font-mono text-xs"
                          title="Marks"
                        />
                        <button
                          type="button"
                          onClick={() => moveQuestion(idx, -1)}
                          className="rounded p-1 text-[#5A6572] hover:bg-white"
                          title="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveQuestion(idx, 1)}
                          className="rounded p-1 text-[#5A6572] hover:bg-white"
                          title="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedQuestions((prev) =>
                              prev.filter((item) => item.questionId !== q.questionId)
                            )
                          }
                          className="rounded p-1 text-red-700 hover:bg-red-50"
                          title="Remove"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-[#E2DFD7] pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave('draft')}
                  className="rounded-lg border border-[#D8D4CA] bg-white px-4 py-2 text-sm font-semibold hover:bg-[#FAF9F6]"
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave('published')}
                  className="rounded-lg bg-[#1D4E4E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#163D3D]"
                >
                  {saving ? 'Saving...' : 'Save & Publish Exam'}
                </button>
              </div>
            </div>
          </div>

          {/* Right: Question Bank Picker */}
          <aside className="lg:col-span-5">
            <div className="sticky top-6 rounded-xl border border-[#E2DFD7] bg-white p-5">
              <h2 className="text-base font-semibold">Pick from Question Bank</h2>
              <div className="mt-3 space-y-2">
                <input
                  type="text"
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  placeholder="Filter questions..."
                  className="w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                />
                <select
                  value={bankSubject}
                  onChange={(e) => setBankSubject(e.target.value)}
                  className="w-full rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                >
                  <option value="">All Subjects</option>
                  {uniqueSubjects.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4 max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
                {filteredBank.map((q) => {
                  const alreadyAdded = selectedIds.has(q.id);
                  return (
                    <div
                      key={q.id}
                      className="rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-3 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <StatusBadge value={q.type} />
                          <span className="font-mono text-xs text-[#5A6572]">{q.marks}m</span>
                        </div>
                        <button
                          type="button"
                          disabled={alreadyAdded}
                          onClick={() => addQuestion(q)}
                          className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold ${
                            alreadyAdded
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-[#1D4E4E] text-white hover:bg-[#163D3D]'
                          }`}
                        >
                          {alreadyAdded ? 'Added' : <><Plus className="h-3 w-3" /> Add</>}
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs font-medium text-[#16202A]">{q.prompt}</p>
                      <p className="mt-1 text-[11px] text-[#5A6572]">
                        {q.subject} · {q.topic}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      )}
    </SidebarLayout>
  );
}
