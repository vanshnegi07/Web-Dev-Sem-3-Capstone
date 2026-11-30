import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, ShieldCheck, ClipboardCheck, FileSpreadsheet } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { StatusBadge } from '../components/StatusBadge';
import { examService } from '../services/examService';
import { formatDateTime } from '../utils/formatters';

export function LandingPage() {
  const [publicExams, setPublicExams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    examService
      .listPublic()
      .then((res) => setPublicExams(res.exams || []))
      .catch(() => setPublicExams([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#16202A]">
      <Navbar />

      <section className="mx-auto max-w-6xl px-4 pb-12 pt-12 sm:px-6 sm:pt-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <span className="inline-block rounded-full border border-[#D8D4CA] bg-white px-3 py-1 text-xs font-medium text-[#1D4E4E]">
              Semester Assessment & Examination Desk
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#16202A] sm:text-5xl sm:leading-[1.12]">
              Structured timed exams, fair evaluation, and clear academic records.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5A6572]">
              EvalDesk connects faculty question banks, scheduled batch tests, server-timed student
              attempts, objective auto-grading, manual subjective review, and audit trails in one
              place.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D4E4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#163D3D]"
              >
                Sign In to Portal
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register"
                className="rounded-lg border border-[#D8D4CA] bg-white px-5 py-2.5 text-sm font-semibold text-[#16202A] hover:bg-[#EAE7DF]"
              >
                Create Student / Faculty Account
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#5A6572]">
                End-to-End Assessment Workflow
              </h2>
              <ol className="mt-4 space-y-3.5 text-sm">
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1D4E4E] font-mono text-xs font-semibold text-white">
                    1
                  </span>
                  <div>
                    <p className="font-semibold text-[#16202A]">Question Bank & Exam Builder</p>
                    <p className="text-xs text-[#5A6572]">
                      Faculty author MCQs, True/False, and Short Answers, set duration, negative
                      marking, and assign batches.
                    </p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1D4E4E] font-mono text-xs font-semibold text-white">
                    2
                  </span>
                  <div>
                    <p className="font-semibold text-[#16202A]">Live Timed Exam Session</p>
                    <p className="text-xs text-[#5A6572]">
                      Question palette, mark-for-review flags, continuous DB auto-save, and automatic
                      timeout submission.
                    </p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1D4E4E] font-mono text-xs font-semibold text-white">
                    3
                  </span>
                  <div>
                    <p className="font-semibold text-[#16202A]">Hybrid Evaluation & Reports</p>
                    <p className="text-xs text-[#5A6572]">
                      Objective answers score instantly; faculty grade short answers with remarks,
                      then publish CSV & printable sheets.
                    </p>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
            <Clock className="h-5 w-5 text-[#1D4E4E]" />
            <h3 className="mt-3 text-sm font-semibold">Server-Authoritative Timer</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#5A6572]">
              Refreshing the browser resumes your active attempt with exact remaining time and saved
              answers.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
            <ClipboardCheck className="h-5 w-5 text-[#1D4E4E]" />
            <h3 className="mt-3 text-sm font-semibold">Auto + Manual Evaluation</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#5A6572]">
              Supports negative marking on objective sections alongside rubric-guided faculty grading.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
            <FileSpreadsheet className="h-5 w-5 text-[#1D4E4E]" />
            <h3 className="mt-3 text-sm font-semibold">Question-Wise Analytics</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#5A6572]">
              Inspect accuracy per topic, pass rates, and export complete exam results as CSV.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
            <ShieldCheck className="h-5 w-5 text-[#1D4E4E]" />
            <h3 className="mt-3 text-sm font-semibold">Role Guards & Audit Trail</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#5A6572]">
              JWT + bcrypt authentication with backend role enforcement and timestamped audit logs.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Published Examination Schedule</h2>
            <p className="text-sm text-[#5A6572]">
              Live schedule synced directly from the assessment database.
            </p>
          </div>
          <Link to="/login" className="text-sm font-semibold text-[#1D4E4E] hover:underline">
            Sign in to attempt &rarr;
          </Link>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-[#E2DFD7] bg-white">
          {loading ? (
            <div className="p-8 text-center text-sm text-[#5A6572]">Loading schedule...</div>
          ) : publicExams.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5A6572]">
              No published examinations at the moment.
            </div>
          ) : (
            <div className="divide-y divide-[#E2DFD7]">
              {publicExams.map((exam) => (
                <div
                  key={exam.id}
                  className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:px-6"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-[#16202A]">{exam.title}</h3>
                      <StatusBadge value={exam.schedule_state} />
                    </div>
                    <p className="mt-1 text-xs text-[#5A6572]">
                      {exam.subject} · {exam.question_count} questions · {exam.total_marks} marks ·{' '}
                      {exam.duration_minutes} mins
                      {exam.negative_marking_enabled
                        ? ` · Negative marking (-${exam.negative_mark_per_wrong})`
                        : ''}
                    </p>
                  </div>
                  <div className="text-left text-xs text-[#5A6572] sm:text-right">
                    <div className="font-mono">
                      Window: {formatDateTime(exam.starts_at)} – {formatDateTime(exam.ends_at)}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1 sm:justify-end">
                      {exam.assigned_groups?.map((g) => (
                        <span
                          key={g.id}
                          className="rounded bg-[#F3F1EC] px-2 py-0.5 font-mono text-[11px] text-[#16202A]"
                        >
                          {g.code}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
