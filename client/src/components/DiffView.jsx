import RiskBadge from './RiskBadge';

export default function DiffView({ comparison }) {
  if (!comparison) return null;
  const { scanA, scanB, scoreDelta, diff } = comparison;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="hg-card p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Baseline Scan (A)</div>
          <div className="font-semibold text-slate-900 dark:text-slate-100 truncate mt-1">{scanA.url}</div>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-2xl font-bold">{scanA.score ?? '-'}</span>
            <RiskBadge riskClass={scanA.riskClass} />
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {new Date(scanA.createdAt).toLocaleString()}
          </div>
        </div>

        <div className="hg-card p-4 flex flex-col items-center justify-center">
          <div className="text-xs uppercase font-semibold text-slate-500 dark:text-slate-400">Score Change</div>
          <div
            className={`text-3xl font-extrabold mt-1 ${
              scoreDelta > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : scoreDelta < 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta}
          </div>
        </div>

        <div className="hg-card p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Target Scan (B)</div>
          <div className="font-semibold text-slate-900 dark:text-slate-100 truncate mt-1">{scanB.url}</div>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-2xl font-bold">{scanB.score ?? '-'}</span>
            <RiskBadge riskClass={scanB.riskClass} />
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {new Date(scanB.createdAt).toLocaleString()}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-emerald-300 dark:border-emerald-800 shadow-sm p-4">
          <h4 className="font-semibold text-emerald-800 dark:text-emerald-300 text-sm mb-2">
            Headers Added ({diff.added.length})
          </h4>
          {diff.added.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">None</p>
          ) : (
            <ul className="space-y-2 text-xs font-mono">
              {diff.added.map((item) => (
                <li key={item.header} className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-2 rounded break-all">
                  <strong>{item.header}:</strong> {String(item.value)}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-red-300 dark:border-red-800 shadow-sm p-4">
          <h4 className="font-semibold text-red-800 dark:text-red-300 text-sm mb-2">
            Headers Removed ({diff.removed.length})
          </h4>
          {diff.removed.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">None</p>
          ) : (
            <ul className="space-y-2 text-xs font-mono">
              {diff.removed.map((item) => (
                <li key={item.header} className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 p-2 rounded break-all">
                  <strong>{item.header}:</strong> {String(item.value)}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-amber-300 dark:border-amber-800 shadow-sm p-4">
          <h4 className="font-semibold text-amber-800 dark:text-amber-300 text-sm mb-2">
            Headers Changed ({diff.changed.length})
          </h4>
          {diff.changed.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">None</p>
          ) : (
            <ul className="space-y-2 text-xs font-mono">
              {diff.changed.map((item) => (
                <li key={item.header} className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-2 rounded break-all space-y-1">
                  <div className="font-bold">{item.header}</div>
                  <div className="text-red-700 dark:text-red-300">- {String(item.before)}</div>
                  <div className="text-emerald-700 dark:text-emerald-300">+ {String(item.after)}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
