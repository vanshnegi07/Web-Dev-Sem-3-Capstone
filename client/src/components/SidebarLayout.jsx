import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  FilePlus2,
  ClipboardCheck,
  BarChart3,
  History,
  Users,
  ShieldAlert,
  UserCog,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { LogoMark } from '../assets/LogoMark';
import { getHomeRouteForRole, useAuth } from '../context/AuthContext';
import { StatusBadge } from './StatusBadge';

const NAV_BY_ROLE = {
  student: [
    { to: '/student', label: 'My Exams', icon: LayoutDashboard, end: true },
    { to: '/student/history', label: 'Result History', icon: History },
    { to: '/profile', label: 'Profile & Password', icon: UserCog },
  ],
  teacher: [
    { to: '/teacher', label: 'Faculty Overview', icon: LayoutDashboard, end: true },
    { to: '/teacher/questions', label: 'Question Bank', icon: BookOpen },
    { to: '/teacher/exams/new', label: 'Exam Builder', icon: FilePlus2 },
    { to: '/teacher/evaluations', label: 'Evaluations', icon: ClipboardCheck },
    { to: '/teacher/reports', label: 'Reports & Analytics', icon: BarChart3 },
    { to: '/profile', label: 'Profile & Password', icon: UserCog },
  ],
  admin: [
    { to: '/admin', label: 'Admin Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: 'Users & Batches', icon: Users },
    { to: '/admin/audit-logs', label: 'Audit Logs', icon: ShieldAlert },
    { to: '/teacher/questions', label: 'Question Bank', icon: BookOpen },
    { to: '/teacher/reports', label: 'Exam Analytics', icon: BarChart3 },
    { to: '/profile', label: 'Profile & Password', icon: UserCog },
  ],
};

export function SidebarLayout({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = NAV_BY_ROLE[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <Link
          to={getHomeRouteForRole(user?.role)}
          className="mb-6 flex items-center gap-2.5 px-2"
          onClick={() => setMobileOpen(false)}
        >
          <LogoMark className="h-8 w-8" />
          <div>
            <span className="block text-sm font-bold tracking-tight text-[#16202A]">
              EvalDesk
            </span>
            <span className="block text-[11px] text-[#5A6572]">Assessment Portal</span>
          </div>
        </Link>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#1D4E4E] text-white'
                      : 'text-[#334155] hover:bg-[#EAE7DF] hover:text-[#16202A]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#E2DFD7] pt-4">
        <div className="mb-3 rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-semibold text-[#16202A]">{user?.name}</p>
            <StatusBadge value={user?.role} />
          </div>
          <p className="mt-0.5 truncate text-xs text-[#5A6572]">{user?.email}</p>
          {user?.class_group_code && (
            <p className="mt-1 font-mono text-[11px] text-[#1D4E4E]">
              {user.class_group_code}
              {user.roll_number ? ` · ${user.roll_number}` : ''}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#D8D4CA] bg-white px-3 py-2 text-sm font-medium text-[#16202A] hover:bg-[#F6F5F1]"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#16202A]">
      {/* Desktop Sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 hidden w-64 border-r border-[#E2DFD7] bg-white lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile Top Bar */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-[#E2DFD7] bg-white px-4 py-3 lg:hidden">
        <Link to={getHomeRouteForRole(user?.role)} className="flex items-center gap-2">
          <LogoMark className="h-7 w-7" />
          <span className="text-sm font-bold">EvalDesk</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="rounded-lg border border-[#E2DFD7] p-2 text-[#16202A]"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-64 bg-white shadow-xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          {(title || actions) && (
            <div className="no-print mb-6 flex flex-col gap-3 border-b border-[#E2DFD7] pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                {title && <h1 className="text-2xl font-bold tracking-tight text-[#16202A]">{title}</h1>}
                {subtitle && <p className="mt-1 text-sm text-[#5A6572]">{subtitle}</p>}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
