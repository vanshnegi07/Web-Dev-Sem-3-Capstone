import { Link } from 'react-router-dom';
import { LogoMark } from '../assets/LogoMark';
import { getHomeRouteForRole, useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user } = useAuth();

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#E2DFD7] bg-[#F6F5F1]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <LogoMark className="h-8 w-8" />
          <div>
            <span className="block text-base font-bold tracking-tight text-[#16202A]">
              EvalDesk
            </span>
            <span className="block text-[11px] font-medium text-[#5A6572]">
              University Assessment Portal
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <Link
              to={getHomeRouteForRole(user.role)}
              className="rounded-lg bg-[#1D4E4E] px-4 py-2 text-sm font-medium text-white hover:bg-[#163D3D]"
            >
              Open {user.role === 'teacher' ? 'Faculty' : user.role === 'admin' ? 'Admin' : 'Student'} Desk
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-[#16202A] hover:bg-[#EAE7DF]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-[#1D4E4E] px-4 py-2 text-sm font-medium text-white hover:bg-[#163D3D]"
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
