import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Clock,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Send,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { attemptService } from '../services/attemptService';
import { useCountdown } from '../hooks/useCountdown';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ConfirmModal } from '../components/ConfirmModal';
import { LogoMark } from '../assets/LogoMark';

export function LiveExamPage() {
  const { id: examId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(null);
  const [items, setItems] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [saveState, setSaveState] = useState('Saved');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const attemptRef = useRef(attempt);
  attemptRef.current = attempt;
  const autoSubmitLock = useRef(false);

  useEffect(() => {
    let active = true;
    attemptService
      .startOrResume(examId)
      .then((data) => {
        if (!active) return;
        if (data.autoSubmitted) {
          toast.info('Time expired. Your attempt was automatically submitted.');
          navigate(`/student/attempts/${data.attempt.id}/submitted`, { replace: true });
          return;
        }
        setAttempt(data.attempt);
        setItems(data.items || []);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err.message || 'Unable to load exam workspace.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [examId, navigate, toast]);

  const persistAnswer = useCallback(
    async (questionId, response, isMarkedForReview) => {
      const currentAttempt = attemptRef.current;
      if (!currentAttempt) return;
      setSaveState('Saving...');
      try {
        await attemptService.saveAnswer(currentAttempt.id, {
          questionId,
          response,
          isMarkedForReview,
        });
        setSaveState('Saved');
      } catch (err) {
        if (err.data?.error?.autoSubmitted) {
          toast.info('Time expired. Your exam was automatically submitted.');
          navigate(`/student/attempts/${currentAttempt.id}/submitted`, { replace: true });
        } else {
          setSaveState('Retry pending');
        }
      }
    },
    [navigate, toast]
  );

  const handleFinalSubmit = useCallback(
    async (autoSubmitted = false) => {
      const currentAttempt = attemptRef.current;
      if (!currentAttempt || submitting) return;
      if (autoSubmitted && autoSubmitLock.current) return;
      if (autoSubmitted) autoSubmitLock.current = true;

      setSubmitting(true);
      try {
        const answers = itemsRef.current.map((item) => ({
          questionId: item.question_id,
          response: item.response,
          isMarkedForReview: item.is_marked_for_review,
        }));
        const res = await attemptService.submit(currentAttempt.id, {
          autoSubmitted,
          answers,
        });
        if (autoSubmitted) {
          toast.info('Time is up. Exam submitted automatically.');
        } else {
          toast.success('Exam submitted successfully.');
        }
        navigate(`/student/attempts/${res.attempt.id}/submitted`, { replace: true });
      } catch (err) {
        toast.error(err.message || 'Failed to submit exam.');
        setSubmitting(false);
        autoSubmitLock.current = false;
      }
    },
    [navigate, submitting, toast]
  );

  const { secondsLeft, formatted } = useCountdown(attempt?.remaining_seconds ?? null, {
    enabled: Boolean(attempt && attempt.status === 'in_progress' && !submitting),
    onExpire: () => handleFinalSubmit(true),
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F5F1] pt-24">
        <LoadingSpinner label="Preparing live exam paper..." />
      </div>
    );
  }

  if (loadError || !attempt || items.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F5F1] p-4">
        <div className="max-w-md rounded-xl border border-[#E2DFD7] bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#16202A]">Cannot Open Exam Session</h1>
          <p className="mt-2 text-sm text-[#5A6572]">
            {loadError || 'No questions were found in this assessment.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/student')}
            className="mt-5 rounded-lg bg-[#1D4E4E] px-4 py-2 text-sm font-semibold text-white"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = items[currentIndex];
  const answeredCount = items.filter((q) => String(q.response || '').trim().length > 0).length;
  const markedCount = items.filter((q) => q.is_marked_for_review).length;
  const unansweredCount = items.length - answeredCount;

  const updateLocalQuestion = (questionId, patch, saveNow = false) => {
    setItems((prev) =>
      prev.map((q) => (q.question_id === questionId ? { ...q, ...patch } : q))
    );
    if (saveNow) {
      const target = items.find((q) => q.question_id === questionId);
      const nextResp = patch.response !== undefined ? patch.response : target?.response || '';
      const nextMarked =
        patch.is_marked_for_review !== undefined
          ? patch.is_marked_for_review
          : target?.is_marked_for_review || false;
      persistAnswer(questionId, nextResp, nextMarked);
    }
  };

  const goToIndex = (nextIdx) => {
    const q = items[currentIndex];
    if (q) {
      persistAnswer(q.question_id, q.response, q.is_marked_for_review);
    }
    setCurrentIndex(nextIdx);
  };

  const timerTone =
    secondsLeft <= 60
      ? 'border-red-300 bg-red-50 text-red-800'
      : secondsLeft <= 300
        ? 'border-amber-300 bg-amber-50 text-amber-800'
        : 'border-[#D8D4CA] bg-[#FAF9F6] text-[#16202A]';

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#16202A]">
      {/* Sticky Top Exam Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E2DFD7] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-7 w-7" />
            <div>
              <h1 className="text-sm font-bold text-[#16202A] sm:text-base">
                {attempt.exam_title}
              </h1>
              <p className="text-xs text-[#5A6572]">
                {attempt.exam_subject} · {saveState}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`flex items-center gap-2 rounded-lg border px-3.5 py-1.5 font-mono text-sm font-bold tabular-nums ${timerTone}`}
            >
              <Clock className="h-4 w-4" />
              <span>{formatted}</span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163D3D]"
            >
              <Send className="h-4 w-4" />
              Submit Exam
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Question Paper Card */}
        <section className="lg:col-span-8">
          <div className="rounded-xl border border-[#E2DFD7] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DFD7] pb-4">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-[#1D4E4E] px-2.5 py-1 font-mono text-xs font-semibold text-white">
                  Q{currentIndex + 1} / {items.length}
                </span>
                <span className="text-xs font-medium text-[#5A6572]">{currentQuestion.topic}</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded border border-[#E2DFD7] bg-[#FAF9F6] px-2.5 py-1 font-mono font-semibold">
                  {currentQuestion.max_marks} mark{currentQuestion.max_marks > 1 ? 's' : ''}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateLocalQuestion(
                      currentQuestion.question_id,
                      { is_marked_for_review: !currentQuestion.is_marked_for_review },
                      true
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 font-medium ${
                    currentQuestion.is_marked_for_review
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-[#D8D4CA] bg-white text-[#5A6572] hover:bg-[#FAF9F6]'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {currentQuestion.is_marked_for_review ? 'Marked for Review' : 'Mark for Review'}
                </button>
              </div>
            </div>

            <p className="mt-5 text-base font-medium leading-relaxed text-[#16202A]">
              {currentQuestion.prompt}
            </p>

            {/* Answer Input */}
            <div className="mt-6">
              {(currentQuestion.type === 'mcq' || currentQuestion.type === 'true_false') && (
                <div className="space-y-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const selected = currentQuestion.response === opt;
                    const letter = String.fromCharCode(65 + idx);
                    return (
                      <label
                        key={opt}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3.5 text-sm transition-colors ${
                          selected
                            ? 'border-[#1D4E4E] bg-[#1D4E4E]/5 font-medium text-[#16202A]'
                            : 'border-[#E2DFD7] bg-[#FAF9F6] text-[#334155] hover:border-[#C5C0B5]'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q-${currentQuestion.question_id}`}
                          value={opt}
                          checked={selected}
                          onChange={() =>
                            updateLocalQuestion(
                              currentQuestion.question_id,
                              { response: opt },
                              true
                            )
                          }
                          className="h-4 w-4 accent-[#1D4E4E]"
                        />
                        <span className="font-mono text-xs font-semibold text-[#5A6572]">
                          {letter}.
                        </span>
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {currentQuestion.type === 'short_answer' && (
                <div>
                  <textarea
                    rows={6}
                    value={currentQuestion.response}
                    onChange={(e) =>
                      updateLocalQuestion(
                        currentQuestion.question_id,
                        { response: e.target.value },
                        false
                      )
                    }
                    onBlur={() =>
                      persistAnswer(
                        currentQuestion.question_id,
                        currentQuestion.response,
                        currentQuestion.is_marked_for_review
                      )
                    }
                    placeholder="Write a concise, clear response here. Your answer saves automatically when you navigate or click Save."
                    className="w-full rounded-lg border border-[#D8D4CA] bg-[#FAF9F6] p-3.5 text-sm leading-relaxed outline-none focus:border-[#1D4E4E] focus:bg-white"
                  />
                  <div className="mt-2 flex items-center justify-between text-xs text-[#5A6572]">
                    <span>{currentQuestion.response.length} characters</span>
                    <button
                      type="button"
                      onClick={() =>
                        persistAnswer(
                          currentQuestion.question_id,
                          currentQuestion.response,
                          currentQuestion.is_marked_for_review
                        )
                      }
                      className="font-semibold text-[#1D4E4E] hover:underline"
                    >
                      Save Answer Now
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Controls */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2DFD7] pt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => goToIndex(currentIndex - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D8D4CA] bg-white px-3.5 py-2 text-sm font-medium hover:bg-[#FAF9F6] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateLocalQuestion(currentQuestion.question_id, { response: '' }, true)
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm text-[#5A6572] hover:bg-[#FAF9F6]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear
                </button>
              </div>

              {currentIndex < items.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goToIndex(currentIndex + 1)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#1D4E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163D3D]"
                >
                  Save &amp; Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    persistAnswer(
                      currentQuestion.question_id,
                      currentQuestion.response,
                      currentQuestion.is_marked_for_review
                    );
                    setConfirmOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163D3D]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Save &amp; Review Submit
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Question Palette Sidebar */}
        <aside className="lg:col-span-4">
          <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#5A6572]">
              Question Palette
            </h2>

            <div className="mt-4 grid grid-cols-5 gap-2">
              {items.map((q, idx) => {
                const hasAns = String(q.response || '').trim().length > 0;
                const isCurrent = idx === currentIndex;
                let style = 'border-[#D8D4CA] bg-white text-[#16202A]';
                if (hasAns && q.is_marked_for_review) {
                  style = 'border-amber-500 bg-[#1D4E4E] text-white ring-2 ring-amber-300';
                } else if (hasAns) {
                  style = 'border-[#1D4E4E] bg-[#1D4E4E] text-white';
                } else if (q.is_marked_for_review) {
                  style = 'border-amber-400 bg-amber-100 text-amber-900';
                }

                return (
                  <button
                    key={q.question_id}
                    type="button"
                    onClick={() => goToIndex(idx)}
                    className={`h-10 rounded-lg border font-mono text-sm font-semibold transition-all ${style} ${
                      isCurrent ? 'ring-2 ring-[#16202A] ring-offset-1' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 border-t border-[#E2DFD7] pt-4 text-xs text-[#5A6572]">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-[#1D4E4E]" />
                <span>Answered ({answeredCount})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded border border-amber-400 bg-amber-100" />
                <span>Marked ({markedCount})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded border border-[#D8D4CA] bg-white" />
                <span>Unanswered ({unansweredCount})</span>
              </div>
            </div>

            {attempt.negative_marking_enabled && (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                Negative marking active: -{attempt.negative_mark_per_wrong} marks per wrong
                objective answer.
              </div>
            )}
          </div>
        </aside>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Submit Examination?"
        message="Once submitted, you cannot change your responses."
        confirmLabel="Confirm & Submit"
        busy={submitting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => handleFinalSubmit(false)}
      >
        <div className="grid grid-cols-3 gap-2 rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-3 text-center text-xs">
          <div>
            <p className="font-mono text-base font-bold text-[#1D4E4E]">{answeredCount}</p>
            <p className="text-[#5A6572]">Answered</p>
          </div>
          <div>
            <p className="font-mono text-base font-bold text-amber-700">{markedCount}</p>
            <p className="text-[#5A6572]">Marked</p>
          </div>
          <div>
            <p className="font-mono text-base font-bold text-[#16202A]">{unansweredCount}</p>
            <p className="text-[#5A6572]">Unanswered</p>
          </div>
        </div>
      </ConfirmModal>
    </div>
  );
}
