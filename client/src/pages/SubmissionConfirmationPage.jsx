import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { attemptService } from '../services/attemptService';
import { formatDateTime } from '../utils/formatters';

export function SubmissionConfirmationPage() {
  const { attemptId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    attemptService
      .getResult(attemptId)
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [attemptId]);

  if (loading) {
    return (
      <SidebarLayout title="Submission Receipt">
        <LoadingSpinner />
      </SidebarLayout>
    );
  }

  if (!data) {
    return (
      <SidebarLayout title="Submission Receipt">
        <div className="rounded-xl border border-[#E2DFD7] bg-white p-6">
          <p className="text-sm text-[#5A6572]">Submission record not found.</p>
          <Link to="/student" className="mt-4 inline-block text-sm font-semibold text-[#1D4E4E]">
            &larr; Return to My Exams
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  const { attempt } = data;

  return (
    <SidebarLayout title="Submission Confirmed">
      <div className="mx-auto max-w-xl rounded-xl border border-[#E2DFD7] bg-white p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-[#16202A]">{attempt.exam_title}</h2>
        <p className="mt-1 text-sm text-[#5A6572]">
          {attempt.auto_submitted
            ? 'Your exam timer reached 00:00 and your answers were submitted automatically.'
            : 'Your responses have been recorded and locked.'}
        </p>

        <div className="mt-6 grid gap-3 rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-4 text-left text-sm sm:grid-cols-2">
          <div>
            <span className="text-xs text-[#5A6572]">Evaluation Status</span>
            <div className="mt-1">
              <StatusBadge value={attempt.status} />
            </div>
          </div>
          <div>
            <span className="text-xs text-[#5A6572]">Submitted At</span>
            <p className="mt-1 flex items-center gap-1 font-mono text-xs font-medium">
              <Clock className="h-3.5 w-3.5 text-[#5A6572]" />
              {formatDateTime(attempt.submitted_at)}
            </p>
          </div>
          <div>
            <span className="text-xs text-[#5A6572]">Objective Auto-Score</span>
            <p className="mt-0.5 font-mono text-base font-bold text-[#16202A]">
              {attempt.objective_score}
            </p>
          </div>
          <div>
            <span className="text-xs text-[#5A6572]">Current Total</span>
            <p className="mt-0.5 font-mono text-base font-bold text-[#1D4E4E]">
              {attempt.total_score} / {attempt.total_marks} ({attempt.percentage}%)
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to={`/student/attempts/${attempt.id}/result`}
            className="rounded-lg bg-[#1D4E4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#163D3D]"
          >
            View Detailed Result Sheet
          </Link>
          <Link
            to="/student"
            className="rounded-lg border border-[#D8D4CA] bg-white px-5 py-2.5 text-sm font-semibold text-[#16202A] hover:bg-[#FAF9F6]"
          >
            Back to My Exams
          </Link>
        </div>
      </div>
    </SidebarLayout>
  );
}
