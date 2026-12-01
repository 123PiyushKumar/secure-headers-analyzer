import { CheckCircle2, Loader2 } from 'lucide-react';

const STEPS = [
  { key: 'connecting', label: 'Connecting' },
  { key: 'fetching', label: 'Fetching headers' },
  { key: 'analyzing', label: 'Analyzing' },
  { key: 'scoring', label: 'Scoring' }
];

const ORDER = ['queued', 'connecting', 'fetching', 'analyzing', 'scoring', 'done'];

export default function ProgressSteps({ currentStep = 'queued' }) {
  const currentIdx = ORDER.indexOf(currentStep);

  return (
    <div className="hg-card p-6">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">Scan Progress</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {STEPS.map((step, i) => {
          const stepIdx = ORDER.indexOf(step.key);
          const done = currentIdx > stepIdx || currentStep === 'done';
          const active = currentStep === step.key;

          return (
            <div
              key={step.key}
              className={`flex items-center gap-3 p-3.5 rounded-lg border transition-all ${
                done
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300'
                  : active
                    ? 'bg-blue-50 border-blue-300 text-blue-800 dark:bg-blue-950/50 dark:border-blue-800 dark:text-blue-300 shadow-sm'
                    : 'bg-slate-50 border-slate-300 text-slate-600 dark:bg-slate-800/50 dark:border-slate-700 dark:text-slate-400'
              }`}
            >
              {done ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : active ? (
                <Loader2 className="w-5 h-5 text-blue-600 dark:text-blue-400 animate-spin shrink-0" />
              ) : (
                <span className="w-5 h-5 rounded-full border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center text-[10px] font-bold shrink-0">
                  {i + 1}
                </span>
              )}
              <span className="text-sm font-semibold">{step.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
