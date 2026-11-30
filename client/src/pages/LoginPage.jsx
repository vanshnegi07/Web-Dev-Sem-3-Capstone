import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { getHomeRouteForRole, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEMO_ACCOUNTS = [
  { role: 'Student', email: 'student@evaldesk.edu', name: 'Vansh Negi (CSE-SEM4)' },
  { role: 'Teacher', email: 'teacher@evaldesk.edu', name: 'Prof. Siddharth Verma' },
  { role: 'Teacher 2', email: 'meera.iyer@evaldesk.edu', name: 'Dr. Meera Iyer' },
  { role: 'Admin', email: 'admin@evaldesk.edu', name: 'Dr. Kavita Rao' },
];

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      toast.success(`Welcome back, ${user.name}`);
      navigate(getHomeRouteForRole(user.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password@123');
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#F6F5F1]">
      <Navbar />
      <div className="mx-auto grid max-w-4xl gap-6 px-4 py-12 sm:px-6 md:grid-cols-12">
        <div className="rounded-xl border border-[#E2DFD7] bg-white p-6 sm:p-8 md:col-span-7">
          <h1 className="text-2xl font-bold tracking-tight text-[#16202A]">Sign in to EvalDesk</h1>
          <p className="mt-1 text-sm text-[#5A6572]">
            Access your student, faculty, or examination cell workspace.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-[#16202A]">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#5A6572]" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@evaldesk.edu"
                  className="w-full rounded-lg border border-[#D8D4CA] bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1D4E4E] focus:ring-2 focus:ring-[#1D4E4E]/15"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="block text-sm font-medium text-[#16202A]">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-medium text-[#1D4E4E] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#5A6572]" />
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-lg border border-[#D8D4CA] bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1D4E4E] focus:ring-2 focus:ring-[#1D4E4E]/15"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#1D4E4E] py-2.5 text-sm font-semibold text-white hover:bg-[#163D3D] disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#5A6572]">
            New student or faculty member?{' '}
            <Link to="/register" className="font-semibold text-[#1D4E4E] hover:underline">
              Create an account
            </Link>
          </p>
        </div>

        <aside className="rounded-xl border border-[#E2DFD7] bg-white p-6 md:col-span-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#5A6572]">
            Demo Evaluation Accounts
          </h2>
          <p className="mt-1 text-xs text-[#5A6572]">
            Click any role below to autofill credentials (password:{' '}
            <code className="rounded bg-[#F3F1EC] px-1.5 py-0.5 font-mono text-[#16202A]">
              Password@123
            </code>
            ).
          </p>
          <div className="mt-4 space-y-2.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemo(acc.email)}
                className="w-full rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-3 text-left transition-colors hover:border-[#1D4E4E] hover:bg-white"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#1D4E4E]">
                    {acc.role}
                  </span>
                  <span className="font-mono text-[11px] text-[#5A6572]">Fill &rarr;</span>
                </div>
                <p className="mt-0.5 text-sm font-medium text-[#16202A]">{acc.name}</p>
                <p className="font-mono text-xs text-[#5A6572]">{acc.email}</p>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
