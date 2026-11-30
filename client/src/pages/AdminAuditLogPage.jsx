import { useEffect, useState } from 'react';
import { SidebarLayout } from '../components/SidebarLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Pagination } from '../components/Pagination';
import { StatusBadge } from '../components/StatusBadge';
import { adminService } from '../services/adminService';
import { formatDateTime } from '../utils/formatters';

export function AdminAuditLogPage() {
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    adminService
      .listAuditLogs({ action, page, limit: 15 })
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, [action, page]);

  return (
    <SidebarLayout
      title="System Audit Logs"
      subtitle="Immutable trail of authentication, exam publishing, live starts, submissions, and grading."
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2DFD7] bg-white p-4">
        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
        >
          <option value="">All Audit Events</option>
          <option value="USER_LOGIN">USER_LOGIN</option>
          <option value="USER_REGISTERED">USER_REGISTERED</option>
          <option value="EXAM_PUBLISHED">EXAM_PUBLISHED</option>
          <option value="EXAM_STARTED">EXAM_STARTED</option>
          <option value="EXAM_SUBMITTED">EXAM_SUBMITTED</option>
          <option value="EXAM_AUTO_SUBMITTED">EXAM_AUTO_SUBMITTED</option>
          <option value="ATTEMPT_EVALUATED">ATTEMPT_EVALUATED</option>
          <option value="USER_UPDATED_BY_ADMIN">USER_UPDATED_BY_ADMIN</option>
        </select>
        <span className="font-mono text-xs text-[#5A6572]">{data.total} event(s) logged</span>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-[#E2DFD7] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2DFD7] bg-[#FAF9F6] text-xs uppercase text-[#5A6572]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Actor</th>
                  <th className="px-4 py-3 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DFD7]">
                {data.items.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#5A6572]">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-[#EAE7DF] px-2 py-0.5 font-mono text-xs font-semibold">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{log.actor_name || 'System'}</span>
                        {log.actor_role && <StatusBadge value={log.actor_role} />}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5A6572]">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
        </div>
      )}
    </SidebarLayout>
  );
}
