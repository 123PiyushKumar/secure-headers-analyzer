import { AlertTriangle, CheckCircle2, Info, ShieldCheck } from 'lucide-react';

const severityStyles = {
  high: 'border-red-300 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200',
  medium: 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200',
  low: 'border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200',
  info: 'border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300'
};

function Metric({ label, value }) {
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/40 p-3">
      <div className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">{value}</div>
      <div className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>
    </div>
  );
}

function Requirement({ label, passed }) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="text-slate-700 dark:text-slate-300">{label}</span>
      <span className={`font-bold ${passed ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`}>
        {passed ? 'Met' : 'Not met'}
      </span>
    </div>
  );
}

export default function HstsAnalysis({ hsts }) {
  if (!hsts?.present) {
    return (
      <section className="hg-card p-5 sm:p-6 space-y-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Deep HSTS Analysis</h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          No Strict-Transport-Security header was returned. The main findings section reports the missing header.
        </p>
      </section>
    );
  }

  const summary = hsts.issueSummary || {};
  const readiness = hsts.preloadReadiness || {};
  const requirements = readiness.requirements || {};
  const directives = hsts.directives || {};
  const issues = hsts.issues || [];

  return (
    <section className="hg-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Deep HSTS Analysis</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Directive validation, HSTS duration, subdomain coverage and header-level preload readiness.
          </p>
        </div>
        <span className={`w-fit rounded-full px-3 py-1 text-xs font-bold border ${hsts.validOverHttps ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'}`}>
          {hsts.validOverHttps ? 'Valid over HTTPS' : hsts.ignoredOnHttp ? 'Ignored over HTTP' : 'Needs attention'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Metric label="Max-age" value={hsts.maxAgeDays == null ? 'Invalid' : `${hsts.maxAgeDays} days`} />
        <Metric label="Subdomains" value={hsts.includeSubDomains ? 'Included' : 'Not included'} />
        <Metric label="Preload flag" value={hsts.preload ? 'Present' : 'Absent'} />
        <Metric label="Diagnostics" value={summary.total || 0} />
      </div>

      {hsts.ignoredOnHttp && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          Browsers ignore HSTS received over an insecure HTTP connection. The header must be delivered over HTTPS.
        </div>
      )}

      <div className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Parsed directives</h3>
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 divide-y divide-slate-200 dark:divide-slate-700 overflow-hidden">
          {Object.entries(directives).length ? Object.entries(directives).map(([name, value]) => (
            <div key={name} className="grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-1 sm:gap-3 p-3">
              <code className="text-xs font-bold text-slate-800 dark:text-slate-200 break-all">{name}</code>
              <code className="text-xs text-slate-600 dark:text-slate-400 break-all">{value == null ? '(standalone directive)' : value || '(empty value)'}</code>
            </div>
          )) : <p className="p-3 text-xs text-slate-500">No directives could be parsed.</p>}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Preload header readiness</h3>
          <span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase ${readiness.headerRequirementsMet ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'}`}>
            {readiness.status === 'header-ready' ? 'Header requirements met' : 'Header requirements not met'}
          </span>
        </div>
        <div className="space-y-2">
          <Requirement label="Header delivered over HTTPS" passed={Boolean(requirements.servedOverHttps)} />
          <Requirement label="max-age is at least one year" passed={Boolean(requirements.maxAgeAtLeastOneYear)} />
          <Requirement label="includeSubDomains is present" passed={Boolean(requirements.includeSubDomains)} />
          <Requirement label="preload directive is present" passed={Boolean(requirements.preloadDirective)} />
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Header-level assessment only. It does not verify certificate validity, every subdomain, redirects, or actual inclusion in a browser preload list.
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Detailed findings</h3>
          {issues.length === 0 && <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="w-4 h-4" /> No parser findings</span>}
        </div>
        {issues.map((issue, index) => (
          <article key={`${issue.code}-${index}`} className={`rounded-lg border p-3.5 ${severityStyles[issue.severity] || severityStyles.info}`}>
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-xs font-bold">{issue.title}</h4>
                  <span className="text-[10px] uppercase font-extrabold tracking-wide opacity-75">{issue.severity}</span>
                </div>
                {issue.directive && <p className="text-[11px] opacity-90">Directive: <code>{issue.directive}</code></p>}
                {issue.evidence && <p className="text-[11px] opacity-90 break-all">Evidence: <code>{issue.evidence}</code></p>}
                <p className="text-xs opacity-90">{issue.recommendation}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      {!hsts.includeSubDomains && (
        <div className="text-[11px] text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg p-3">
          Caution: enabling includeSubDomains affects every subdomain. Confirm that all subdomains support HTTPS before deploying it.
        </div>
      )}
    </section>
  );
}
