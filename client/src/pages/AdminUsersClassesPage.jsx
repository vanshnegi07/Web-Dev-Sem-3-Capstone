import { useEffect, useState } from 'react';
import { Plus, Trash2, Search } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmModal } from '../components/ConfirmModal';
import { adminService } from '../services/adminService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';

export function AdminUsersClassesPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [newGroup, setNewGroup] = useState({
    code: '',
    name: '',
    department: 'Computer Science & Engineering',
    semester: 4,
  });
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [deleteGroupTarget, setDeleteGroupTarget] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [userRes, grpRes] = await Promise.all([
        adminService.listUsers({ search: debouncedSearch, role: roleFilter }),
        adminService.listClassGroups(),
      ]);
      setUsers(userRes.users || []);
      setGroups(grpRes.classGroups || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [debouncedSearch, roleFilter]);

  const handleToggleActive = async (targetUser) => {
    try {
      await adminService.updateUser(targetUser.id, { isActive: !targetUser.is_active });
      toast.success(
        `${targetUser.name} ${targetUser.is_active ? 'deactivated' : 'reactivated'}.`
      );
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRoleChange = async (targetUser, role) => {
    try {
      await adminService.updateUser(targetUser.id, { role });
      toast.success(`Updated ${targetUser.name}'s role to ${role}.`);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newGroup.code.trim() || !newGroup.name.trim()) {
      toast.error('Batch code and name are required.');
      return;
    }
    setCreatingGroup(true);
    try {
      await adminService.createClassGroup({
        ...newGroup,
        semester: Number(newGroup.semester),
      });
      setNewGroup({
        code: '',
        name: '',
        department: 'Computer Science & Engineering',
        semester: 4,
      });
      toast.success('Class batch created.');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!deleteGroupTarget) return;
    try {
      await adminService.deleteClassGroup(deleteGroupTarget.id);
      toast.success('Class batch deleted.');
      setDeleteGroupTarget(null);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <SidebarLayout
      title="Users & Academic Batches"
      subtitle="Control account status, role assignments, and student class groups."
    >
      <div className="space-y-8">
        {/* Class Groups */}
        <section className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateGroup}
            className="space-y-3 rounded-xl border border-[#E2DFD7] bg-white p-5 lg:col-span-4"
          >
            <h2 className="text-base font-semibold">Add Class / Batch</h2>
            <div>
              <label className="block text-xs font-medium text-[#5A6572]">Batch Code</label>
              <input
                type="text"
                value={newGroup.code}
                onChange={(e) => setNewGroup({ ...newGroup, code: e.target.value })}
                placeholder="e.g. CSE-SEM5"
                className="mt-1 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 font-mono text-sm uppercase outline-none focus:border-[#1D4E4E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A6572]">Full Batch Name</label>
              <input
                type="text"
                value={newGroup.name}
                onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
                placeholder="e.g. B.Tech CSE — Semester V"
                className="mt-1 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-[#5A6572]">Department</label>
                <input
                  type="text"
                  value={newGroup.department}
                  onChange={(e) => setNewGroup({ ...newGroup, department: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-xs outline-none focus:border-[#1D4E4E]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A6572]">Semester</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={newGroup.semester}
                  onChange={(e) => setNewGroup({ ...newGroup, semester: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 font-mono text-sm outline-none focus:border-[#1D4E4E]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={creatingGroup}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1D4E4E] py-2 text-sm font-semibold text-white hover:bg-[#163D3D]"
            >
              <Plus className="h-4 w-4" />
              Create Batch
            </button>
          </form>

          <div className="rounded-xl border border-[#E2DFD7] bg-white p-5 lg:col-span-8">
            <h2 className="mb-3 text-base font-semibold">Registered Batches ({groups.length})</h2>
            <div className="divide-y divide-[#E2DFD7]">
              {groups.map((g) => (
                <div key={g.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#EAE7DF] px-2 py-0.5 font-mono text-xs font-semibold">
                        {g.code}
                      </span>
                      <span className="text-sm font-semibold">{g.name}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#5A6572]">
                      {g.department} · Semester {g.semester} · {g.student_count} student(s) ·{' '}
                      {g.assigned_exam_count} assigned exam(s)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteGroupTarget(g)}
                    className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                    title="Delete batch"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Users Table */}
        <section className="rounded-xl border border-[#E2DFD7] bg-white">
          <div className="flex flex-col justify-between gap-3 border-b border-[#E2DFD7] p-5 sm:flex-row sm:items-center">
            <h2 className="text-base font-semibold">Platform Users ({users.length})</h2>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#5A6572]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, email, roll..."
                  className="rounded-lg border border-[#D8D4CA] py-1.5 pl-9 pr-3 text-sm outline-none focus:border-[#1D4E4E]"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-lg border border-[#D8D4CA] bg-white px-3 py-1.5 text-sm outline-none"
              >
                <option value="">All Roles</option>
                <option value="student">Students</option>
                <option value="teacher">Teachers</option>
                <option value="admin">Admins</option>
              </select>
            </div>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2DFD7] bg-[#FAF9F6] text-xs uppercase text-[#5A6572]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">User</th>
                    <th className="px-4 py-3 font-semibold">Batch / Dept</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2DFD7]">
                  {users.map((u) => {
                    const isSelf = u.id === currentUser?.id;
                    return (
                      <tr key={u.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium">{u.name}</p>
                          <p className="font-mono text-xs text-[#5A6572]">{u.email}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#5A6572]">
                          {u.class_group_code ? (
                            <span className="font-mono font-semibold text-[#16202A]">
                              {u.class_group_code}
                              {u.roll_number ? ` · ${u.roll_number}` : ''}
                            </span>
                          ) : (
                            u.department || '—'
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            disabled={isSelf}
                            value={u.role}
                            onChange={(e) => handleRoleChange(u, e.target.value)}
                            className="rounded border border-[#D8D4CA] bg-white px-2 py-1 text-xs disabled:opacity-50"
                          >
                            <option value="student">student</option>
                            <option value="teacher">teacher</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            value={u.is_active ? 'active' : 'closed'}
                            label={u.is_active ? 'Active' : 'Deactivated'}
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleToggleActive(u)}
                            className="rounded-lg border border-[#D8D4CA] bg-white px-3 py-1 text-xs font-medium hover:bg-[#FAF9F6] disabled:opacity-40"
                          >
                            {u.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        open={Boolean(deleteGroupTarget)}
        variant="danger"
        title="Delete Class Batch?"
        message={`Delete ${deleteGroupTarget?.code}? Students in this batch will become unassigned.`}
        confirmLabel="Delete Batch"
        onCancel={() => setDeleteGroupTarget(null)}
        onConfirm={handleDeleteGroup}
      />
    </SidebarLayout>
  );
}
