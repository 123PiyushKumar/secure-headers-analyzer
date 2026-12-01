import FixSnippet from './FixSnippet';

const SEV_STYLE = {
  critical: 'bg-red-50 text-red-800 border-red-300 dark:bg-red-950/70 dark:text-red-300 dark:border-red-800',
  high: 'bg-orange-50 text-orange-800 border-orange-300 dark:bg-orange-950/70 dark:text-orange-300 dark:border-orange-800',
  medium: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
  low: 'bg-blue-50 text-blue-800 border-blue-300 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800'
};

export default function FindingList({ findings = [] }) {
  if (findings.length === 0) {
    return (
      <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-xl p-6 text-emerald-900 dark:text-emerald-200 text-sm font-medium">
        No security header misconfigurations were found for the evaluated controls.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {findings.map((finding, idx) => (
        <div key={`${finding.id}-${idx}`} className="hg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wide border ${
                  SEV_STYLE[finding.severity] || 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                }`}
              >
                {finding.severity}
              </span>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                {finding.title}
              </h4>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-mono text-slate-700 dark:text-slate-300">
              {finding.header}
            </span>
          </div>

          <div className="mt-3 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg p-3 text-slate-800 dark:text-slate-300 break-all">
            Evidence: {String(finding.evidence || '(missing)')}
          </div>

          <div className="mt-3 space-y-1.5 text-sm">
            <p className="text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-slate-100">Why it matters:</strong> {finding.why}
            </p>
            <p className="text-emerald-800 dark:text-emerald-300">
              <strong className="text-emerald-950 dark:text-emerald-200">Recommended fix:</strong> {finding.fix}
            </p>
          </div>

          {finding.snippets && <FixSnippet snippets={finding.snippets} />}
        </div>
      ))}
    </div>
  );
}
