import { useState } from 'react';

const CLASSES = [
  { key: 'low', label: 'Low', cls: 'border-emerald-300 bg-emerald-50 text-emerald-800' },
  { key: 'moderate', label: 'Moderate', cls: 'border-amber-300 bg-amber-50 text-amber-800' },
  { key: 'high', label: 'High', cls: 'border-orange-300 bg-orange-50 text-orange-800' },
  { key: 'critical', label: 'Critical', cls: 'border-red-300 bg-red-50 text-red-800' }
];

/**
 * Blind labeling card: intentionally displays raw headers and protocol only,
 * hiding RBSA scores to avoid circular ground-truth contamination.
 */
export default function LabelCard({ item, onSubmit, submitting }) {
  const [riskClass, setRiskClass] = useState('');
  const [confidence, setConfidence] = useState(4);
  const [notes, setNotes] = useState('');

  if (!item) return null;

  const handleSave = (e) => {
    e.preventDefault();
    if (!riskClass) return;
    onSubmit({
      scanId: item.id,
      riskClass,
      confidence: Number(confidence),
      notes
    });
    setRiskClass('');
    setNotes('');
  };

  return (
    <form
      onSubmit={handleSave}
      className="hg-card p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Blind Sample (RBSA Score Hidden)
          </span>
          <div className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-0.5">
            Protocol: <span className="font-mono uppercase">{item.protocol}</span> · Category:{' '}
            <span className="capitalize">{item.category}</span> · Consistency:{' '}
            {typeof item.consistency === 'number' ? `${Math.round(item.consistency * 100)}%` : 'N/A'}
          </div>
        </div>
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">ID: {item.id}</span>
      </div>

      <div>
        <h4 className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 mb-2">
          Raw Response Headers
        </h4>
        <div className="bg-slate-950 border border-slate-800 text-slate-100 rounded-lg p-4 font-mono text-xs space-y-1.5 max-h-72 overflow-y-auto">
          {Object.entries(item.headersRaw || {}).length === 0 ? (
            <div className="text-slate-400">(no security headers present)</div>
          ) : (
            Object.entries(item.headersRaw).map(([k, v]) => (
              <div key={k} className="break-all">
                <span className="text-emerald-400">{k}:</span> {String(v)}
              </div>
            ))
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2">
          Assign Risk Label
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {CLASSES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setRiskClass(c.key)}
              className={`py-2.5 px-3 rounded-lg border text-sm font-semibold transition ${
                riskClass === c.key
                  ? `${c.cls} ring-2 ring-slate-900 dark:ring-emerald-400`
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Confidence (1-5): {confidence}
          </label>
          <input
            type="range"
            min={1}
            max={5}
            value={confidence}
            onChange={(e) => setConfidence(e.target.value)}
            className="w-full"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Notes</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional reasoning..."
            className="hg-input py-1.5 text-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={!riskClass || submitting}
        className="hg-btn-primary text-sm"
      >
        {submitting ? 'Saving...' : 'Submit Label & Next'}
      </button>
    </form>
  );
}
