const STYLES = {
  low: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800',
  moderate: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
  high: 'bg-orange-50 text-orange-800 border-orange-300 dark:bg-orange-950/70 dark:text-orange-300 dark:border-orange-800',
  critical: 'bg-red-50 text-red-800 border-red-300 dark:bg-red-950/70 dark:text-red-300 dark:border-red-800'
};

export default function RiskBadge({ riskClass, size = 'md' }) {
  const key = String(riskClass || 'moderate').toLowerCase();
  const cls =
    STYLES[key] ||
    'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  const padding = size === 'lg' ? 'px-3.5 py-1 text-xs sm:text-sm' : 'px-2.5 py-0.5 text-[11px]';

  return (
    <span
      className={`inline-flex items-center font-bold uppercase tracking-wide rounded-md border whitespace-nowrap ${cls} ${padding}`}
    >
      {key} Risk
    </span>
  );
}
