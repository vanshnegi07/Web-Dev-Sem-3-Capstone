import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { authService } from '../services/authService';
import { useToast } from '../context/ToastContext';

export function ForgotPasswordPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [demoToken, setDemoToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleRequestToken = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Enter your registered email address.');
      return;
    }
    setBusy(true);
    try {
      const data = await authService.forgotPassword(email.trim());
      if (data.demoResetToken) {
        setDemoToken(data.demoResetToken);
        setToken(data.demoResetToken);
      }
      toast.info(data.message);
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    if (!token.trim() || newPassword.length < 8) {
      setError('Enter the reset token and a new password (min 8 characters).');
      return;
    }
    setBusy(true);
    try {
      await authService.resetPassword({ email: email.trim(), token: token.trim(), newPassword });
      toast.success('Password reset complete. Please sign in.');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F5F1]">
      <Navbar />
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-[#E2DFD7] bg-white p-6 sm:p-8">
          <h1 className="text-xl font-bold">Reset Password</h1>
          <p className="mt-1 text-sm text-[#5A6572]">
            {step === 1
              ? 'Request a temporary recovery token for your account.'
              : 'Enter the recovery token and your new password.'}
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </div>
          )}

          {demoToken && step === 2 && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
              Development mode token: <span className="font-mono font-bold">{demoToken}</span>
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleRequestToken} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-medium">Registered Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@evaldesk.edu"
                  className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#1D4E4E] py-2.5 text-sm font-semibold text-white hover:bg-[#163D3D]"
              >
                {busy ? 'Generating...' : 'Send Reset Token'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-medium">Recovery Token</label>
                <input
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 font-mono text-sm uppercase outline-none focus:border-[#1D4E4E]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1.5 w-full rounded-lg border border-[#D8D4CA] px-3 py-2 text-sm outline-none focus:border-[#1D4E4E]"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#1D4E4E] py-2.5 text-sm font-semibold text-white hover:bg-[#163D3D]"
              >
                {busy ? 'Updating...' : 'Reset Password'}
              </button>
            </form>
          )}

          <p className="mt-5 text-center text-sm">
            <Link to="/login" className="font-medium text-[#1D4E4E] hover:underline">
              &larr; Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
