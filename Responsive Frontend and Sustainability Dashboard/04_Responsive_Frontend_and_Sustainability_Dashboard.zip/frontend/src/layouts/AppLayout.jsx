import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  Target,
  CalendarClock,
  Sparkles,
  Trophy,
  User,
  LogOut,
  Leaf,
  Menu,
  X,
  Database,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/track', label: 'Track Activity', icon: PlusCircle },
  { to: '/budget', label: 'Carbon Budget', icon: Target },
  { to: '/history', label: 'History & Heatmap', icon: CalendarClock },
  { to: '/recommendations', label: 'AI Insights', icon: Sparkles },
  { to: '/achievements', label: 'Achievements', icon: Trophy },
  { to: '/profile', label: 'Profile & Settings', icon: User },
];

export default function AppLayout() {
  const { user, logout, authMode, integrations } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      toast.info('Signed out successfully.');
      navigate('/login');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const initials = (user?.name || user?.email || 'E')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0f2e1c] text-emerald-50">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-6 border-b border-white/10">
        <NavLink to="/dashboard" className="flex items-center gap-3 group" onClick={() => setSidebarOpen(false)}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-950/50">
            <Leaf className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-lg font-extrabold tracking-tight text-white leading-none">EcoTrack</p>
            <p className="text-[11px] font-medium text-emerald-300/80 mt-0.5">AI Carbon Monitor</p>
          </div>
        </NavLink>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-emerald-200 hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                isActive
                  ? 'bg-emerald-500/20 text-white ring-1 ring-emerald-400/30 shadow-sm'
                  : 'text-emerald-100/75 hover:text-white hover:bg-white/[0.06]'
              }`
            }
          >
            <Icon className="w-[18px] h-[18px] shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Integration Status Pill */}
      <div className="px-4 py-3 mx-3 mb-3 rounded-xl bg-white/[0.05] border border-white/10 text-[11px] space-y-1.5">
        <div className="flex items-center gap-1.5 font-semibold text-emerald-300">
          <Database className="w-3.5 h-3.5" />
          System Mode
        </div>
        <div className="flex items-center justify-between text-emerald-100/80">
          <span>Auth / DB</span>
          <span className="font-semibold text-white">
            {authMode === 'firebase' ? 'Firebase' : 'Local Dev'}
          </span>
        </div>
        <div className="flex items-center justify-between text-emerald-100/80">
          <span>Groq AI</span>
          <span className={`font-semibold ${integrations?.groq_ai?.configured ? 'text-emerald-300' : 'text-amber-300'}`}>
            {integrations?.groq_ai?.configured ? 'Connected' : 'Fallback'}
          </span>
        </div>
        <div className="flex items-center justify-between text-emerald-100/80">
          <span>Carbon API</span>
          <span className={`font-semibold ${integrations?.carbon_interface?.configured ? 'text-emerald-300' : 'text-amber-300'}`}>
            {integrations?.carbon_interface?.configured ? 'Live API' : 'Factors'}
          </span>
        </div>
      </div>

      {/* User Footer */}
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-emerald-500/30 ring-1 ring-emerald-400/40 flex items-center justify-center text-xs font-bold text-white shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{user?.name || 'EcoTracker'}</p>
            <p className="text-[11px] text-emerald-200/70 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-100 bg-white/[0.06] hover:bg-rose-500/20 hover:text-rose-200 border border-white/10 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f5f8f5]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile Bar */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white/90 backdrop-blur-md border-b border-emerald-900/10">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-xl text-slate-700 hover:bg-emerald-50"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center">
              <Leaf className="w-4 h-4 text-white" />
            </div>
            <span className="font-extrabold text-slate-900 tracking-tight">EcoTrack</span>
          </div>
          <NavLink
            to="/track"
            className="p-2 rounded-xl text-emerald-700 hover:bg-emerald-50"
            title="Log Activity"
          >
            <PlusCircle className="w-5 h-5" />
          </NavLink>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
