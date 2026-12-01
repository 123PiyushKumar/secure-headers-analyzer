import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

function readTheme() {
  if (typeof window === 'undefined') return false;
  const saved = localStorage.getItem('hg_theme');
  if (saved === 'dark') return true;
  if (saved === 'light') return false;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches || false;
}

function applyTheme(dark) {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }
  if (typeof window !== 'undefined') {
    localStorage.setItem('hg_theme', dark ? 'dark' : 'light');
  }
}

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(readTheme);

  useEffect(() => {
    applyTheme(isDark);
  }, [isDark]);

  useEffect(() => {
    const sync = () => setIsDark(readTheme());
    window.addEventListener('hg-theme-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('hg-theme-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggle = () => {
    const next = !isDark;
    applyTheme(next);
    setIsDark(next);
    window.dispatchEvent(new Event('hg-theme-change'));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-700 shadow-sm transition text-xs font-semibold"
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      <span className="hidden xl:inline">{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
