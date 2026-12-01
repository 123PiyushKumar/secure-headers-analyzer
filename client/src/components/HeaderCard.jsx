function statusMeta(q) {
  if (q === null || q === undefined) {
    return {
      label: 'N/A',
      cls: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
    };
  }
  if (q >= 0.99) {
    return {
      label: 'Strong',
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800'
    };
  }
  if (q > 0) {
    return {
      label: 'Weak / Partial',
      cls: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800'
    };
  }
  return {
    label: 'Missing / Fail',
    cls: 'bg-red-50 text-red-800 border-red-300 dark:bg-red-950/70 dark:text-red-300 dark:border-red-800'
  };
}

export default function HeaderCard({ title, quality, rawValue, notes }) {
  const meta = statusMeta(quality);

  return (
    <div className="hg-card-hover p-4 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-semibold text-slate-900 dark:text-slate-100 text-sm leading-snug">
          {title}
        </h4>
        <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border shrink-0 ${meta.cls}`}>
          {meta.label}
        </span>
      </div>

      {/* Render raw untrusted header value strictly as plain text (never dangerouslySetInnerHTML) */}
      <div className="bg-slate-50 dark:bg-slate-950/90 border border-slate-300 dark:border-slate-800 rounded-lg p-3 text-xs font-mono text-slate-800 dark:text-slate-300 break-all max-h-28 overflow-y-auto">
        {rawValue ? String(rawValue) : '(header not returned)'}
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="font-mono">q = {quality === null || quality === undefined ? 'N/A' : quality}</span>
        {notes && <span className="truncate ml-2">{notes}</span>}
      </div>
    </div>
  );
}
