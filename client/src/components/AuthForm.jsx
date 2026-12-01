import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

export default function AuthForm({ mode = 'login', onSubmit, error, loading }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'register') {
      onSubmit({ name, email, password });
    } else {
      onSubmit({ email, password });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="hg-card p-6 sm:p-8 space-y-5 max-w-md mx-auto">
      <div className="flex items-center gap-3">
        <span className="w-10 h-10 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {mode === 'register' ? 'Create Account' : 'Sign In'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Access history, monitoring, and research tools
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {mode === 'register' && (
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Full Name
          </label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="hg-input"
            placeholder="Alex Researcher"
          />
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          Email Address
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="hg-input"
          placeholder="you@example.com"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          Password
        </label>
        <input
          type="password"
          required
          minLength={mode === 'register' ? 8 : 1}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="hg-input"
          placeholder="••••••••"
        />
      </div>

      <button type="submit" disabled={loading} className="w-full hg-btn-primary py-2.5">
        {loading ? 'Please wait...' : mode === 'register' ? 'Create Account' : 'Sign In'}
      </button>
    </form>
  );
}
