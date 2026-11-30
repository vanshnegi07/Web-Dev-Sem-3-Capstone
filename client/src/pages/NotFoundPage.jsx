import { Link } from 'react-router-dom';
import { getHomeRouteForRole, useAuth } from '../context/AuthContext';

export function NotFoundPage() {
  const { user } = useAuth();
  const target = user ? getHomeRouteForRole(user.role) : '/';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F5F1] px-4 text-center">
      <span className="font-mono text-sm font-semibold text-[#1D4E4E]">404</span>
      <h1 className="mt-2 text-2xl font-bold text-[#16202A]">Page not found</h1>
      <p className="mt-1 max-w-md text-sm text-[#5A6572]">
        The assessment page or record you requested does not exist or has been moved.
      </p>
      <Link
        to={target}
        className="mt-6 rounded-lg bg-[#1D4E4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#163D3D]"
      >
        Return to {user ? 'Dashboard' : 'Home'}
      </Link>
    </div>
  );
}
