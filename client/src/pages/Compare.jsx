import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { GitCompare } from 'lucide-react';
import { scanApi } from '../api/endpoints';
import DiffView from '../components/DiffView';

export default function Compare() {
  const [params, setParams] = useSearchParams();
  const [scanA, setScanA] = useState(params.get('a') || '');
  const [scanB, setScanB] = useState(params.get('b') || '');

  const historyQuery = useQuery({
    queryKey: ['scans-for-compare'],
    queryFn: () => scanApi.list({ limit: 50 })
  });

  const a = params.get('a');
  const b = params.get('b');

  const compareQuery = useQuery({
    queryKey: ['compare-scans', a, b],
    queryFn: () => scanApi.compare(a, b),
    enabled: Boolean(a && b)
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (scanA && scanB) {
      setParams({ a: scanA, b: scanB });
    }
  };

  const options = (historyQuery.data?.items || []).filter((s) => s.status === 'done');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Compare Scans
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Inspect score deltas and added, removed, or modified security headers over time.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="hg-card p-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Baseline Scan (A)
          </label>
          <select value={scanA} onChange={(e) => setScanA(e.target.value)} className="hg-input">
            <option value="">Select scan A...</option>
            {options.map((s) => (
              <option key={s.id} value={s.id}>
                {s.url} ({s.score}/100 - {new Date(s.createdAt).toLocaleDateString()})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Target Scan (B)
          </label>
          <select value={scanB} onChange={(e) => setScanB(e.target.value)} className="hg-input">
            <option value="">Select scan B...</option>
            {options.map((s) => (
              <option key={s.id} value={s.id}>
                {s.url} ({s.score}/100 - {new Date(s.createdAt).toLocaleDateString()})
              </option>
            ))}
          </select>
        </div>

        <button type="submit" disabled={!scanA || !scanB} className="hg-btn-primary">
          <GitCompare className="w-4 h-4" /> Compare
        </button>
      </form>

      {compareQuery.isLoading && (
        <div className="hg-card p-8 text-center text-sm text-slate-500 dark:text-slate-400 animate-pulse">
          Comparing scans...
        </div>
      )}
      {compareQuery.isError && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {compareQuery.error?.response?.data?.error || 'Failed to compare scans.'}
        </div>
      )}
      {compareQuery.data && <DiffView comparison={compareQuery.data} />}
    </div>
  );
}
