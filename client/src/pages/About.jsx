import { AlertOctagon, ShieldCheck } from 'lucide-react';
import { GRADE_BANDS } from '../utils/grade';

const WEIGHTS = [
  { name: 'Content-Security-Policy (CSP)', weight: 25, rule: '0 missing; 0.3 report-only or unsafe-*; 0.6 incomplete; 1.0 strict' },
  { name: 'Strict-Transport-Security (HSTS)', weight: 20, rule: '0 missing/HTTP; 0.4 <6m; 0.7 6–12m; 0.85 >=1y; 1.0 >=1y + includeSubDomains' },
  { name: 'HTTP to HTTPS Redirect', weight: 13, rule: '0 none; 0.5 temporary (302/307); 1.0 permanent (301/308) or direct HTTPS' },
  { name: 'X-Frame-Options / frame-ancestors', weight: 8, rule: '0 missing; 0.5 ALLOW-FROM; 1.0 DENY, SAMEORIGIN, or CSP frame-ancestors' },
  { name: 'X-Content-Type-Options', weight: 8, rule: '0 missing/wrong; 1.0 exactly nosniff' },
  { name: 'Referrer-Policy', weight: 8, rule: '0 missing/unsafe-url; 0.7 origin; 1.0 strict-origin-when-cross-origin / no-referrer' },
  { name: 'Permissions-Policy', weight: 8, rule: '0 missing; 0.5 limited; 1.0 restricts camera, microphone, geolocation' },
  { name: 'Cross-Origin-Opener-Policy (COOP)', weight: 5, rule: '0 missing; 1.0 same-origin / same-origin-allow-popups (supports N/A)' },
  { name: 'Cross-Origin-Resource-Policy (CORP)', weight: 5, rule: '0 missing; 1.0 same-origin / same-site (supports N/A)' }
];

export default function About() {
  return (
    <div className="space-y-8">
      <section className="hg-card p-6 sm:p-8 space-y-3">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4" /> Methodology & Scoring
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          How HeaderGuard (H-HSHAF) Evaluates Security Headers
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          HeaderGuard computes a deterministic Rule-Based Security Analyzer (RBSA) score{' '}
          <code className="font-mono font-semibold">S = 100 × sum(w × q) / sum(w)</code> across all
          applicable controls (capped at 100), and derives Risk Index{' '}
          <code className="font-mono font-semibold">R = 100 - S</code>.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Note on CSP nonces: The CSP Builder generates sample browser nonces with{' '}
          <code>crypto.getRandomValues</code> for demonstration only; production CSP nonces must be
          generated per HTTP request on the server.
        </p>
      </section>

      <section className="bg-red-50 dark:bg-red-950/40 rounded-xl border-2 border-red-300 dark:border-red-800 p-6 space-y-2">
        <div className="flex items-center gap-2 text-red-800 dark:text-red-300 font-bold text-base">
          <AlertOctagon className="w-5 h-5 shrink-0" />
          Research Honesty & Model Status Notice
        </div>
        <p className="text-sm text-red-900 dark:text-red-200">
          <strong>ML models are proposed / optional and are not pre-trained by default.</strong> Until
          human-labeled scans are collected and trained in Model Lab, the ML service returns{' '}
          <em>&quot;Models not trained yet&quot;</em> and live scans use RBSA scoring only.
        </p>
        <p className="text-sm text-red-900 dark:text-red-200">
          Any benchmark figures discussed in the H-HSHAF paper §4 (such as 95.2% / 93.1% / 92.3% /
          89.6%) are <strong>synthetic illustrations</strong>, not measured results from this
          deployment, and the 5,000-origin dataset is a proposed target. Model Lab displays measured
          evaluation metrics only.
        </p>
      </section>

      <section className="hg-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          RBSA Control Weights
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-300 dark:divide-slate-800 text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-600 dark:text-slate-400 border-b border-slate-300 dark:border-slate-700">
                <th className="py-2 pr-4">Control</th>
                <th className="py-2 pr-4">Weight</th>
                <th className="py-2">Quality (q) Rubric</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {WEIGHTS.map((w) => (
                <tr key={w.name}>
                  <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-slate-100">{w.name}</td>
                  <td className="py-2.5 pr-4 font-mono text-emerald-700 dark:text-emerald-400">{w.weight}%</td>
                  <td className="py-2.5 text-slate-700 dark:text-slate-300 text-xs">{w.rule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="hg-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Letter Grade Bands (0–100 Cap)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {GRADE_BANDS.map((b) => (
            <div
              key={b.grade}
              className="p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-center"
            >
              <div className="text-lg font-extrabold text-slate-900 dark:text-slate-100">{b.grade}</div>
              <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                {b.min}–{b.max}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{b.label}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
