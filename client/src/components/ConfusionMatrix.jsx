const LABELS = ['Low', 'Mod', 'High', 'Crit'];

export default function ConfusionMatrix({ title, matrix }) {
  if (!Array.isArray(matrix) || matrix.length === 0) return null;

  return (
    <div className="hg-card p-4">
      <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-3">{title}</h4>
      <div className="overflow-x-auto">
        <table className="text-xs text-center border-collapse w-full">
          <thead>
            <tr>
              <th className="p-1.5 text-slate-500 dark:text-slate-400">True \ Pred</th>
              {LABELS.map((l) => (
                <th key={l} className="p-1.5 font-semibold text-slate-700 dark:text-slate-200">
                  {l}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, rIdx) => (
              <tr key={rIdx}>
                <td className="p-1.5 font-semibold text-slate-700 dark:text-slate-200">{LABELS[rIdx] || rIdx}</td>
                {row.map((val, cIdx) => (
                  <td
                    key={cIdx}
                    className={`p-2 border border-slate-300 dark:border-slate-700 font-mono ${
                      rIdx === cIdx
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 font-bold text-emerald-900 dark:text-emerald-300'
                        : 'bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {val}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
