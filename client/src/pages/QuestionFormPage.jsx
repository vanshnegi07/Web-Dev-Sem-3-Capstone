import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { questionService } from '../services/questionService';
import { useToast } from '../context/ToastContext';

const DEFAULT_FORM = {
  subject: 'Data Structures & Algorithms',
  topic: '',
  type: 'mcq',
  prompt: '',
  options: ['', '', '', ''],
  correctAnswer: '',
  marks: 2,
  difficulty: 'medium',
  explanation: '',
};

export function QuestionFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState(DEFAULT_FORM);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    questionService
      .getOne(id)
      .then((res) => {
        const q = res.question;
        setForm({
          subject: q.subject,
          topic: q.topic,
          type: q.type,
          prompt: q.prompt,
          options: q.options?.length ? q.options : ['', '', '', ''],
          correctAnswer: q.correct_answer || '',
          marks: q.marks,
          difficulty: q.difficulty,
          explanation: q.explanation || '',
        });
      })
      .catch((err) => {
        toast.error(err.message);
        navigate('/teacher/questions');
      })
      .finally(() => setLoading(false));
  }, [id, isEdit, navigate, toast]);

  const handleTypeChange = (nextType) => {
    setForm((prev) => ({
      ...prev,
      type: nextType,
      correctAnswer: nextType === 'true_false' ? 'True' : '',
      options: nextType === 'mcq' ? (prev.options.length >= 2 ? prev.options : ['', '', '', '']) : [],
    }));
  };

  const updateOption = (idx, value) => {
    setForm((prev) => {
      const next = [...prev.options];
      const wasCorrect = prev.correctAnswer === prev.options[idx];
      next[idx] = value;
      return {
        ...prev,
        options: next,
        correctAnswer: wasCorrect ? value : prev.correctAnswer,
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.topic.trim() || !form.prompt.trim()) {
      toast.error('Subject, topic, and question prompt are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        marks: Number(form.marks),
      };
      if (isEdit) {
        await questionService.update(id, payload);
        toast.success('Question updated.');
      } else {
        await questionService.create(payload);
        toast.success('Question added to bank.');
      }
      navigate('/teacher/questions');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SidebarLayout
      title={isEdit ? `Edit Question #${id}` : 'Create Bank Question'}
      subtitle="Author an MCQ, True/False, or Short-Answer item."
      actions={
        <Link
          to="/teacher/questions"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D4CA] bg-white px-3.5 py-2 text-sm font-medium hover:bg-[#FAF9F6]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Bank
        </Link>
      }
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mx-auto max-w-3xl space-y-5 rounded-xl border border-[#E2DFD7] bg-white p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium">Subject</label>
              <input
                type="text"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="e.g. Operating Systems"
                className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Topic</label>
              <input
                type="text"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                placeholder="e.g. Deadlocks"
                className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium">Question Type</label>
              <select
                value={form.type}
                onChange={(e) => handleTypeChange(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
              >
                <option value="mcq">Multiple Choice (MCQ)</option>
                <option value="true_false">True / False</option>
                <option value="short_answer">Short Answer (Subjective)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Difficulty</label>
              <select
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Default Marks</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="100"
                value={form.marks}
                onChange={(e) => setForm({ ...form, marks: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 font-mono text-sm outline-none focus:border-[#1D4E4E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium">Question Prompt</label>
            <textarea
              rows={3}
              value={form.prompt}
              onChange={(e) => setForm({ ...form, prompt: e.target.value })}
              placeholder="Write the complete question statement..."
              className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
            />
          </div>

          {form.type === 'mcq' && (
            <div className="space-y-3 rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Options (select the correct answer)</span>
                {form.options.length < 6 && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, options: [...form.options, ''] })}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4E4E]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Option
                  </button>
                )}
              </div>

              {form.options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="correctOption"
                    checked={Boolean(opt) && form.correctAnswer === opt}
                    onChange={() => setForm({ ...form, correctAnswer: opt })}
                    className="h-4 w-4 accent-[#1D4E4E]"
                    title="Mark as correct answer"
                  />
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => updateOption(idx, e.target.value)}
                    placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                    className="flex-1 rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                  />
                  {form.options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = form.options.filter((_, i) => i !== idx);
                        setForm({
                          ...form,
                          options: next,
                          correctAnswer: form.correctAnswer === opt ? '' : form.correctAnswer,
                        });
                      }}
                      className="rounded p-1.5 text-[#5A6572] hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {form.type === 'true_false' && (
            <div>
              <span className="block text-sm font-medium">Correct Answer</span>
              <div className="mt-1.5 flex gap-3">
                {['True', 'False'].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setForm({ ...form, correctAnswer: val })}
                    className={`rounded-lg border px-5 py-2 text-sm font-medium ${
                      form.correctAnswer === val
                        ? 'border-[#1D4E4E] bg-[#1D4E4E] text-white'
                        : 'border-[#D8D4CA] bg-white text-[#16202A]'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>
          )}

          {form.type === 'short_answer' && (
            <div>
              <label className="block text-sm font-medium">Model Answer / Evaluation Key</label>
              <textarea
                rows={3}
                value={form.correctAnswer}
                onChange={(e) => setForm({ ...form, correctAnswer: e.target.value })}
                placeholder="Expected key points for manual grading..."
                className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium">
              Post-Submission Explanation (optional)
            </label>
            <textarea
              rows={2}
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              placeholder="Shown to students on their result review sheet..."
              className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-[#E2DFD7] pt-4">
            <Link
              to="/teacher/questions"
              className="rounded-lg border border-[#D8D4CA] bg-white px-4 py-2 text-sm font-medium"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#1D4E4E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#163D3D] disabled:opacity-50"
            >
              {saving ? 'Saving...' : isEdit ? 'Update Question' : 'Save Question'}
            </button>
          </div>
        </form>
      )}
    </SidebarLayout>
  );
}
