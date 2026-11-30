import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, ShieldAlert, BookOpen, FileText } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { adminService } from '../services/adminService';
import { formatDateTime } from '../utils/formatters';

export function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getSummary()
      .then((res) => setSummary(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !summary) {
    return (
      <SidebarLayout title="Administration Overview">
        <LoadingSpinner />
      </SidebarLayout>
    );
  }

  const totalUsers = summary.userCounts.reduce((s, r) => s + r.count, 0);
  const totalExams = summary.examCounts.reduce((s, r) => s + r.count, 0);

  return (
    <SidebarLayout
      title="Administration & Audit Desk"
      subtitle="Manage user roles, academic batches, assessments, and system audit events."
      actions={
        <>
          <Link
            to="/admin/users"
            className="rounded-lg border border-[#D8D4CA] bg-white px-3.5 py-2 text-sm font-medium hover:bg-[#FAF9F6]"
          >
            Manage Users &amp; Batches
          </Link>
          <Link
            to="/admin/audit-logs"
            className="rounded-lg bg-[#1D4E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163D3D]"
          >
            Full Audit Log
          </Link>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
          <div className="flex items-center justify-between text-[#5A6572]">
            <span className="text-xs font-medium uppercase">Total Users</span>
            <Users className="h-4 w-4" />
          </div>
          <p className="mt-1 font-mono text-2xl font-bold">{totalUsers}</p>
          <p className="mt-1 text-xs text-[#5A6572]">
            {summary.groupTotal} active batches
          </p>
        </div>

        <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
          <div className="flex items-center justify-between text-[#5A6572]">
            <span className="text-xs font-medium uppercase">Question Bank</span>
            <BookOpen className="h-4 w-4" />
          </div>
          <p className="mt-1 font-mono text-2xl font-bold">{summary.questionTotal}</p>
          <p className="mt-1 text-xs text-[#5A6572]">Across all subjects</p>
        </div>

        <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
          <div className="flex items-center justify-between text-[#5A6572]">
            <span className="text-xs font-medium uppercase">Exams</span>
            <FileText className="h-4 w-4" />
          </div>
          <p className="mt-1 font-mono text-2xl font-bold">{totalExams}</p>
          <p className="mt-1 text-xs text-[#5A6572]">
            {summary.attemptStats?.total || 0} student attempts
          </p>
        </div>

        <div className="rounded-xl border border-[#E2DFD7] bg-white p-5">
          <div className="flex items-center justify-between text-[#5A6572]">
            <span className="text-xs font-medium uppercase">Pending Reviews</span>
            <ShieldAlert className="h-4 w-4 text-amber-700" />
          </div>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-700">
            {summary.attemptStats?.pending_eval || 0}
          </p>
          <p className="mt-1 text-xs text-[#5A6572]">
            {summary.attemptStats?.evaluated || 0} evaluated
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#E2DFD7] bg-white p-5 lg:col-span-4">
          <h2 className="text-base font-semibold">Role Breakdown</h2>
          <div className="mt-4 space-y-3">
            {summary.userCounts.map((row) => (
              <div
                key={row.role}
                className="flex items-center justify-between rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
              >
                <StatusBadge value={row.role} />
                <span className="font-mono text-xs font-semibold">
                  {row.active_count} active / {row.count} total
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E2DFD7] bg-white p-5 lg:col-span-8">
          <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-3">
            <h2 className="text-base font-semibold">Recent Audit Trail</h2>
            <Link to="/admin/audit-logs" className="text-xs font-semibold text-[#1D4E4E] hover:underline">
              View All &rarr;
            </Link>
          </div>
          <div className="mt-3 divide-y divide-[#E2DFD7]">
            {summary.recentLogs.map((log) => (
              <div key={log.id} className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:items-center">
                <div>
                  <span className="rounded bg-[#EAE7DF] px-2 py-0.5 font-mono text-[11px] font-semibold">
                    {log.action}
                  </span>
                  <span className="ml-2 text-sm text-[#16202A]">
                    {log.actor_name || 'System'}
                  </span>
                  {log.details && (
                    <p className="mt-0.5 text-xs text-[#5A6572]">{log.details}</p>
                  )}
                </div>
                <span className="font-mono text-[11px] text-[#5A6572]">
                  {formatDateTime(log.created_at)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
