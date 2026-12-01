export default function MetricsTable({ runs = [] }) {
  if (runs.length === 0) {
    return (
      <div className="hg-card p-6 text-sm text-slate-500 dark:text-slate-400">
        No measured model evaluation runs recorded yet. Train models in the ML service first.
      </div>
    );
  }

  return (
    <div className="hg-card overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-300 dark:divide-slate-800 text-sm">
        <thead className="bg-slate-100 dark:bg-slate-800/60 border-b border-slate-300 dark:border-slate-700">
          <tr>
            {['Model', 'Version', 'Accuracy', 'Precision', 'Recall', 'F1', 'FPR', 'FNR', 'Latency (ms)'].map(
              (h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase"
                >
                  {h}
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {runs.map((run, idx) => {
            const m = run.metrics || {};
            const fmt = (v) => (typeof v === 'number' ? v.toFixed(3) : '-');
            return (
              <tr key={run._id || `${run.name}-${idx}`}>
                <td className="px-4 py-3 font-semibold uppercase text-slate-900 dark:text-slate-100">{run.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">{run.version}</td>
                <td className="px-4 py-3">{fmt(m.accuracy)}</td>
                <td className="px-4 py-3">{fmt(m.precision)}</td>
                <td className="px-4 py-3">{fmt(m.recall)}</td>
                <td className="px-4 py-3 font-semibold">{fmt(m.f1)}</td>
                <td className="px-4 py-3">{fmt(m.fpr)}</td>
                <td className="px-4 py-3">{fmt(m.fnr)}</td>
                <td className="px-4 py-3">{typeof m.latencyMs === 'number' ? m.latencyMs.toFixed(2) : '-'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
