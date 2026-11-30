import { useEffect, useState } from 'react';
import { SidebarLayout } from '../components/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { StatusBadge } from '../components/StatusBadge';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [classGroups, setClassGroups] = useState([]);
  const [profile, setProfile] = useState({
    name: user?.name || '',
    department: user?.department || '',
    bio: user?.bio || '',
    classGroupId: user?.class_group_id ? String(user.class_group_id) : '',
    rollNumber: user?.roll_number || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    if (user?.role === 'student') {
      authService
        .getClassGroups()
        .then((res) => setClassGroups(res.classGroups || []))
        .catch(() => {});
    }
  }, [user?.role]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!profile.name.trim()) {
      toast.error('Name cannot be empty.');
      return;
    }
    setSavingProfile(true);
    try {
      await authService.updateProfile({
        name: profile.name.trim(),
        department: profile.department.trim(),
        bio: profile.bio.trim(),
        classGroupId:
          user?.role === 'student' && profile.classGroupId
            ? Number(profile.classGroupId)
            : undefined,
        rollNumber: user?.role === 'student' ? profile.rollNumber.trim() : undefined,
      });
      await refreshUser();
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!passwords.currentPassword || !passwords.newPassword) {
      toast.error('Fill in both current and new password.');
      return;
    }
    if (passwords.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }

    setSavingPass(true);
    try {
      await authService.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <SidebarLayout
      title="Profile & Security"
      subtitle="Manage your academic profile details and account password."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleProfileSubmit}
          className="rounded-xl border border-[#E2DFD7] bg-white p-6"
        >
          <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-4">
            <div>
              <h2 className="text-base font-semibold">Account Details</h2>
              <p className="text-xs text-[#5A6572]">{user?.email}</p>
            </div>
            <StatusBadge value={user?.role} />
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-medium">Full Name</label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium">Department</label>
              <input
                type="text"
                value={profile.department}
                onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
              />
            </div>

            {user?.role === 'student' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium">Batch / Class Group</label>
                  <select
                    value={profile.classGroupId}
                    onChange={(e) => setProfile({ ...profile, classGroupId: e.target.value })}
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                  >
                    <option value="">Select Batch</option>
                    {classGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.code} — {g.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium">Roll Number</label>
                  <input
                    type="text"
                    value={profile.rollNumber}
                    onChange={(e) => setProfile({ ...profile, rollNumber: e.target.value })}
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 font-mono text-sm outline-none focus:border-[#1D4E4E]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium">Bio / Notes</label>
              <textarea
                rows={3}
                value={profile.bio}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-lg bg-[#1D4E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163D3D] disabled:opacity-50"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>

        <form
          onSubmit={handlePasswordSubmit}
          className="rounded-xl border border-[#E2DFD7] bg-white p-6"
        >
          <div className="border-b border-[#E2DFD7] pb-4">
            <h2 className="text-base font-semibold">Change Password</h2>
            <p className="text-xs text-[#5A6572]">
              Passwords are stored using bcrypt hashing on the server.
            </p>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-medium">Current Password</label>
              <input
                type="password"
                value={passwords.currentPassword}
                onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">New Password</label>
              <input
                type="password"
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                placeholder="Minimum 8 characters"
                className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Confirm New Password</label>
              <input
                type="password"
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
              />
            </div>
            <button
              type="submit"
              disabled={savingPass}
              className="rounded-lg border border-[#D8D4CA] bg-[#FAF9F6] px-4 py-2 text-sm font-semibold text-[#16202A] hover:bg-[#EAE7DF] disabled:opacity-50"
            >
              {savingPass ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </SidebarLayout>
  );
}
