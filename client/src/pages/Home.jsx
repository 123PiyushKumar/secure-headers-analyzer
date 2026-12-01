import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Shield,
  Lock,
  ArrowRight,
  AlertTriangle,
  Globe,
  SlidersHorizontal,
  ChevronRight
} from 'lucide-react';
import { scanApi } from '../api/endpoints';
import RiskBadge from '../components/RiskBadge';
import LearnHeader from '../components/LearnHeader';
import { getLetterGrade } from '../utils/grade';

const HEADER_EXPLANATIONS = [
  {
    slug: 'csp',
    name: 'Content-Security-Policy',
    weight: '25%',
    desc: 'Restricts script, style, and frame sources to mitigate XSS and data injection.'
  },
  {
    slug: 'hsts',
    name: 'Strict-Transport-Security',
    weight: '20%',
    desc: 'Enforces HTTPS connections and prevents SSL-stripping downgrade attacks.'
  },
  {
    slug: 'https-redirect',
    name: 'HTTP → HTTPS Redirect',
    weight: '13%',
    desc: 'Ensures plaintext port 80 requests upgrade permanently (301/308) to HTTPS.'
  },
  {
    slug: 'xfo',
    name: 'X-Frame-Options / frame-ancestors',
    weight: '8%',
    desc: 'Prevents clickjacking by controlling iframe embedding.'
  },
  {
    slug: 'xcto',
    name: 'X-Content-Type-Options',
    weight: '8%',
    desc: 'Stops MIME-type sniffing with nosniff.'
  },
  {
    slug: 'referrer',
    name: 'Referrer-Policy',
    weight: '8%',
    desc: 'Limits sensitive URL leakage across origins.'
  },
  {
    slug: 'permissions',
    name: 'Permissions-Policy',
    weight: '8%',
    desc: 'Restricts camera, microphone, geolocation, and other powerful APIs.'
  },
  {
    slug: 'coop',
    name: 'COOP & CORP Isolation',
    weight: '10%',
    desc: 'Isolates browsing contexts and protects cross-origin resources.'
  }
];

export default function Home() {
  const navigate = useNavigate();
  const [url, setUrl] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [multiPage, setMultiPage] = useState(false);
  const [hasLoginForm, setHasLoginForm] = useState(false);
  const [coopApplicable, setCoopApplicable] = useState(true);
  const [corpApplicable, setCorpApplicable] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const recentQuery = useQuery({
    queryKey: ['recent-scans'],
    queryFn: scanApi.recent
  });

  const scanMutation = useMutation({
    mutationFn: scanApi.create,
    onSuccess: (data) => {
      navigate(`/scans/${data.scanId}`);
    },
    onError: (err) => {
      setErrorMsg(err.response?.data?.error || 'Failed to start scan');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!authorized) {
      setErrorMsg('You must confirm authorization to scan this site.');
      return;
    }

    scanMutation.mutate({
      url: url.trim(),
      authorized: true,
      endpoints: multiPage ? ['/', '/login', '/about', '/nonexistent-404'] : ['/'],
      hasLoginForm,
      applicability: { coop: coopApplicable, corp: corpApplicable }
    });
  };

  return (
    <div className="space-y-7">
      <section className="hg-card p-6 sm:p-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 text-xs font-semibold mb-3">
            <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            HTTP Response Header Security Audit
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            Inspect HTTP Security Headers &amp; Generate Server Fixes
          </h1>
          <p className="mt-2.5 text-slate-600 dark:text-slate-300 text-sm sm:text-base max-w-2xl leading-relaxed">
            Scan a public HTTP/HTTPS target using our SSRF-guarded worker, get a 0–100 RBSA score
            and letter grade, and export copy-paste configurations for Nginx, Apache, IIS, Express,
            and Cloudflare.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4 max-w-3xl">
          {errorMsg && (
            <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-sm text-red-800 dark:text-red-300 flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Globe className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                className="hg-input pl-10 py-3"
              />
            </div>
            <button
              type="submit"
              disabled={scanMutation.isPending}
              className="hg-btn-primary py-3 px-6 whitespace-nowrap"
            >
              {scanMutation.isPending ? 'Queuing Scan...' : 'Scan Headers'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
            <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={authorized}
                onChange={(e) => setAuthorized(e.target.checked)}
                className="mt-0.5 rounded border-slate-400 dark:border-slate-600 text-emerald-600 focus:ring-emerald-500"
              />
              <span>
                I confirm that <strong>I am authorized to scan this site</strong> (passive HTTP
                header inspection only).
              </span>
            </label>

            <button
              type="button"
              onClick={() => setShowAdvanced((s) => !s)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-emerald-400 shrink-0 self-start sm:self-auto"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {showAdvanced ? 'Hide options' : 'Advanced options'}
            </button>
          </div>

          {showAdvanced && (
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-800 dark:text-slate-200">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={multiPage}
                  onChange={(e) => setMultiPage(e.target.checked)}
                />
                Multi-page consistency check (/, /login, /about, 404)
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasLoginForm}
                  onChange={(e) => setHasLoginForm(e.target.checked)}
                />
                Site includes login / authentication form
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={coopApplicable}
                  onChange={(e) => setCoopApplicable(e.target.checked)}
                />
                COOP applicable to this app
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={corpApplicable}
                  onChange={(e) => setCorpApplicable(e.target.checked)}
                />
                CORP applicable to this app
              </label>
            </div>
          )}
        </form>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 hg-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-slate-700 dark:text-emerald-400" />
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Evaluated Security Headers
              </h2>
            </div>
            <Link
              to="/learn"
              className="text-xs font-semibold text-slate-700 dark:text-emerald-400 hover:underline"
            >
              All 9 guides →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {HEADER_EXPLANATIONS.map((h) => (
              <Link
                key={h.name}
                to={`/learn/${h.slug}`}
                className="group p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-300 dark:border-slate-700 hover:border-slate-500 dark:hover:border-slate-500 hover:bg-white dark:hover:bg-slate-800 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                    {h.name}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-300">
                    {h.weight}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {h.desc}
                </p>
              </Link>
            ))}
          </div>
          <LearnHeader />
        </div>

        <div className="hg-card p-5 sm:p-6 flex flex-col">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
            Recent Scans
          </h2>
          {recentQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : (recentQuery.data?.items || []).length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-6 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-center text-sm text-slate-600 dark:text-slate-400">
              No completed scans yet. Start your first scan above.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {recentQuery.data.items.map((item) => (
                <li key={item.id}>
                  <Link
                    to={`/scans/${item.id}`}
                    className="group block p-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 hover:border-slate-500 dark:hover:border-slate-500 hover:bg-white dark:hover:bg-slate-800 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.url}
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-slate-900 dark:group-hover:text-emerald-400 shrink-0 transition" />
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        {typeof item.score === 'number' && (
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[11px] font-bold ${
                              getLetterGrade(item.score).badgeClass
                            }`}
                          >
                            {getLetterGrade(item.score).grade}
                          </span>
                        )}
                        {item.score ?? '-'}/100
                      </span>
                      <RiskBadge riskClass={item.riskClass} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
