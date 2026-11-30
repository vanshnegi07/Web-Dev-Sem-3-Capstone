import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, PlayCircle, Calendar, CheckCircle2, FileText } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';
import { examService } from '../services/examService';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/formatters';

export function StudentDashboard() {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');

  useEffect(() => {
    examService
      .list()
      .then((res) => setExams(res.exams || []))
      .catch(() => setExams([]))
      .finally(() => setLoading(false));
  }, []);

  const activeExams = exams.filter(
    (e) =>
      e.schedule_state === 'active' &&
      (!e.my_attempt || e.my_attempt.status === 'in_progress')
  );
  const upcomingExams = exams.filter((e) => e.schedule_state === 'upcoming');
  const completedExams = exams.filter(
    (e) =>
      (e.my_attempt && e.my_attempt.status !== 'in_progress') ||
      e.schedule_state === 'closed'
  );

  const visibleList =
    tab === 'active'
      ? activeExams
      : tab === 'upcoming'
        ? upcomingExams
        : tab === 'completed'
          ? completedExams
          : exams;

  return (
    <SidebarLayout
      title="Student Examination Desk"
      subtitle={`Assigned assessments for ${user?.class_group_name || user?.class_group_code || 'your batch'}`}
      actions={
        <Link
          to="/student/history"
          className="rounded-lg border border-[#D8D4CA] bg-white px-4 py-2 text-sm font-medium text-[#16202A] hover:bg-[#FAF9F6]"
        >
          View Result History
        </Link>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading assigned assessments..." />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-[#5A6572]">
                Active Assessments
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#1D4E4E]">
                {activeExams.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-[#5A6572]">
                Upcoming Scheduled
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-700">
                {upcomingExams.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2DFD7] bg-white p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-[#5A6572]">
                Completed / Submitted
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#16202A]">
                {completedExams.length}
              </p>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap gap-2">
            {[
              { id: 'all', label: `All (${exams.length})` },
              { id: 'active', label: `Active (${activeExams.length})` },
              { id: 'upcoming', label: `Upcoming (${upcomingExams.length})` },
              { id: 'completed', label: `Completed (${completedExams.length})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-medium ${
                  tab === item.id
                    ? 'bg-[#1D4E4E] text-white'
                    : 'border border-[#D8D4CA] bg-white text-[#16202A] hover:bg-[#FAF9F6]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {visibleList.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No exams in this category"
              description={
                user?.class_group_id
                  ? 'Exams published to your class batch will appear here automatically.'
                  : 'Assign yourself to a class batch in Profile & Password to receive scheduled exams.'
              }
            />
          ) : (
            <div className="space-y-3">
              {visibleList.map((exam) => {
                const attempt = exam.my_attempt;
                const canStartOrResume =
                  (exam.schedule_state === 'active' && !attempt) ||
                  attempt?.status === 'in_progress';

                return (
                  <div
                    key={exam.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2DFD7] bg-white p-5 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-[#16202A]">{exam.title}</h3>
                        <StatusBadge value={exam.schedule_state} />
                        {attempt && <StatusBadge value={attempt.status} />}
                      </div>
                      <p className="text-sm text-[#5A6572]">
                        {exam.subject} · {exam.question_count} questions · {exam.total_marks} marks
                        {exam.negative_marking_enabled
                          ? ` · Negative (-${exam.negative_mark_per_wrong})`
                          : ''}
                      </p>
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#5A6572]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {exam.duration_minutes} minutes
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDateTime(exam.starts_at)} – {formatDateTime(exam.ends_at)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      {canStartOrResume ? (
                        <Link
                          to={
                            attempt?.status === 'in_progress'
                              ? `/student/exams/${exam.id}/attempt`
                              : `/student/exams/${exam.id}/instructions`
                          }
                          className="inline-flex items-center gap-2 rounded-lg bg-[#1D4E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163D3D]"
                        >
                          <PlayCircle className="h-4 w-4" />
                          {attempt?.status === 'in_progress' ? 'Resume Exam' : 'Start Exam'}
                        </Link>
                      ) : attempt ? (
                        <Link
                          to={`/student/attempts/${attempt.id}/result`}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#D8D4CA] bg-[#FAF9F6] px-4 py-2 text-sm font-semibold text-[#16202A] hover:bg-[#EAE7DF]"
                        >
                          <CheckCircle2 className="h-4 w-4 text-[#1D4E4E]" />
                          {attempt.status === 'evaluated'
                            ? `Result: ${attempt.total_score}/${exam.total_marks}`
                            : 'View Submission'}
                        </Link>
                      ) : (
                        <Link
                          to={`/student/exams/${exam.id}/instructions`}
                          className="rounded-lg border border-[#D8D4CA] bg-white px-4 py-2 text-sm font-medium text-[#5A6572] hover:bg-[#FAF9F6]"
                        >
                          View Details
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </SidebarLayout>
  );
}
