import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShieldCheck, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    setOpen(false);
    logout();
    navigate('/login');
  };

  const navClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-md text-xs xl:text-sm font-medium whitespace-nowrap transition ${
      isActive
        ? 'bg-slate-900 text-white dark:bg-emerald-600 dark:text-white'
        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-150">
      <header className="sticky top-0 z-30 border-b border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-slate-900 dark:text-white text-base sm:text-lg shrink-0">
            <span className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span className="tracking-tight">HeaderGuard</span>
            <span className="hidden sm:inline-flex text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
              H-HSHAF
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1 overflow-x-auto py-1">
            <NavLink to="/" className={navClass} end>
              Scan
            </NavLink>
            <NavLink to="/learn" className={navClass}>
              Learn
            </NavLink>
            <NavLink to="/csp-builder" className={navClass}>
              CSP Builder
            </NavLink>
            <NavLink to="/about" className={navClass}>
              About
            </NavLink>
            {user && (
              <>
                <NavLink to="/history" className={navClass}>
                  History
                </NavLink>
                <NavLink to="/compare" className={navClass}>
                  Compare
                </NavLink>
                <NavLink to="/monitoring" className={navClass}>
                  Monitoring
                </NavLink>
              </>
            )}
            {(user?.role === 'analyst' || user?.role === 'admin') && (
              <>
                <NavLink to="/batches" className={navClass}>
                  Batches
                </NavLink>
                <NavLink to="/labels" className={navClass}>
                  Label Tool
                </NavLink>
              </>
            )}
            {user?.role === 'admin' && (
              <NavLink to="/models" className={navClass}>
                Model Lab
              </NavLink>
            )}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <ThemeToggle />
            {user ? (
              <div className="flex items-center gap-2 pl-2.5 border-l border-slate-300 dark:border-slate-700">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 max-w-[140px] truncate">
                  {user.name}
                </span>
                <span className="uppercase text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  {user.role}
                </span>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-300 dark:hover:border-slate-700 transition"
                >
                  <LogOut className="w-3.5 h-3.5" /> Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 pl-2.5 border-l border-slate-300 dark:border-slate-700">
                <Link
                  to="/login"
                  className="px-3 py-1.5 rounded-md text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Login
                </Link>
                <Link to="/register" className="hg-btn-primary text-xs px-3.5 py-1.5">
                  Register
                </Link>
              </div>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <ThemeToggle />
            <button
              className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              onClick={() => setOpen((o) => !o)}
              aria-label="Toggle menu"
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="lg:hidden border-t border-slate-300 dark:border-slate-800 px-4 py-4 bg-white dark:bg-slate-900 space-y-3">
            <div className="grid grid-cols-2 gap-1.5">
              <NavLink to="/" className={navClass} onClick={() => setOpen(false)} end>
                Scan
              </NavLink>
              <NavLink to="/learn" className={navClass} onClick={() => setOpen(false)}>
                Learn Hub
              </NavLink>
              <NavLink to="/csp-builder" className={navClass} onClick={() => setOpen(false)}>
                CSP Builder
              </NavLink>
              <NavLink to="/about" className={navClass} onClick={() => setOpen(false)}>
                About
              </NavLink>
              {user && (
                <>
                  <NavLink to="/history" className={navClass} onClick={() => setOpen(false)}>
                    History
                  </NavLink>
                  <NavLink to="/compare" className={navClass} onClick={() => setOpen(false)}>
                    Compare
                  </NavLink>
                  <NavLink to="/monitoring" className={navClass} onClick={() => setOpen(false)}>
                    Monitoring
                  </NavLink>
                </>
              )}
              {(user?.role === 'analyst' || user?.role === 'admin') && (
                <>
                  <NavLink to="/batches" className={navClass} onClick={() => setOpen(false)}>
                    Batches
                  </NavLink>
                  <NavLink to="/labels" className={navClass} onClick={() => setOpen(false)}>
                    Label Tool
                  </NavLink>
                </>
              )}
              {user?.role === 'admin' && (
                <NavLink to="/models" className={navClass} onClick={() => setOpen(false)}>
                  Model Lab
                </NavLink>
              )}
            </div>

            <div className="pt-3 border-t border-slate-300 dark:border-slate-800 flex items-center justify-between">
              {user ? (
                <>
                  <span className="text-xs text-slate-700 dark:text-slate-300">
                    {user.name} <strong className="uppercase text-emerald-700 dark:text-emerald-400">({user.role})</strong>
                  </span>
                  <button
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Logout
                  </button>
                </>
              ) : (
                <div className="flex w-full gap-2">
                  <Link
                    to="/login"
                    onClick={() => setOpen(false)}
                    className="flex-1 text-center hg-btn-secondary text-xs"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setOpen(false)}
                    className="flex-1 text-center hg-btn-primary text-xs"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      <footer className="border-t border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 py-5 text-xs text-slate-600 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <span>
            HeaderGuard (H-HSHAF) — Passive HTTP Security Header Analyzer. Scores do not replace a
            full application security test.
          </span>
          <div className="flex items-center gap-4 font-medium">
            <Link to="/learn" className="hover:text-slate-900 dark:hover:text-emerald-400">
              Learn Hub
            </Link>
            <Link to="/csp-builder" className="hover:text-slate-900 dark:hover:text-emerald-400">
              CSP Builder
            </Link>
            <Link to="/about" className="hover:text-slate-900 dark:hover:text-emerald-400">
              Methodology
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
