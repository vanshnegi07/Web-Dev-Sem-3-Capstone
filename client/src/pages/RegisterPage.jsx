import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { getHomeRouteForRole, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';

export function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [classGroups, setClassGroups] = useState([]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    classGroupId: '',
    rollNumber: '',
    department: 'Computer Science & Engineering',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    authService
      .getClassGroups()
      .then((data) => {
        const groups = data.classGroups || [];
        setClassGroups(groups);
        if (groups.length > 0) {
          setForm((prev) => ({ ...prev, classGroupId: String(groups[0].id) }));
        }
      })
      .catch(() => {});
  }, []);

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError('Please complete all required fields.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.role === 'student' && !form.classGroupId) {
      setError('Please select your class/batch.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        classGroupId: form.role === 'student' ? Number(form.classGroupId) : null,
        rollNumber: form.role === 'student' ? form.rollNumber.trim() : null,
        department: form.department.trim(),
      });
      toast.success('Account created successfully.');
      navigate(getHomeRouteForRole(user.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F5F1]">
      <Navbar />
      <div className="mx-auto max-w-lg px-4 py-10 sm:px-6">
        <div className="rounded-xl border border-[#E2DFD7] bg-white p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight">Create an EvalDesk account</h1>
          <p className="mt-1 text-sm text-[#5A6572]">
            Register as a Student to attempt scheduled tests, or as Faculty to author exams.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <span className="block text-sm font-medium text-[#16202A]">Account Role</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                {[
                  { value: 'student', label: 'Student' },
                  { value: 'teacher', label: 'Teacher / Examiner' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleChange('role', opt.value)}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                      form.role === opt.value
                        ? 'border-[#1D4E4E] bg-[#1D4E4E] text-white'
                        : 'border-[#D8D4CA] bg-white text-[#16202A] hover:bg-[#FAF9F6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="e.g. Ananya Verma"
                className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium">Institutional Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="name@evaldesk.edu"
                className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
              />
            </div>

            {form.role === 'student' ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium">Class / Batch</label>
                  <select
                    value={form.classGroupId}
                    onChange={(e) => handleChange('classGroupId', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                  >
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
                    value={form.rollNumber}
                    onChange={(e) => handleChange('rollNumber', e.target.value)}
                    placeholder="e.g. 2501730199"
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium">Department</label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => handleChange('department', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                />
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium">Password</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  placeholder="Min 8 characters"
                  className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium">Confirm Password</label>
                <input
                  type="password"
                  value={form.confirmPassword}
                  onChange={(e) => handleChange('confirmPassword', e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#1D4E4E] py-2.5 text-sm font-semibold text-white hover:bg-[#163D3D] disabled:opacity-60"
            >
              {submitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#5A6572]">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#1D4E4E] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
