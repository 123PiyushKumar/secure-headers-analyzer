import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, ExternalLink, Search } from 'lucide-react';
import { HEADERS_LEARN_DATA } from '../data/headers';

export default function Learn() {
  const { header } = useParams();
  const [query, setQuery] = useState('');

  if (header) {
    const idx = HEADERS_LEARN_DATA.findIndex((h) => h.slug === header);
    const item = idx >= 0 ? HEADERS_LEARN_DATA[idx] : null;

    if (!item) {
      return (
        <div className="hg-card p-8 text-center space-y-3">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">Header Guide Not Found</h1>
          <Link to="/learn" className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 underline">
            Back to Learn Hub
          </Link>
        </div>
      );
    }

    const prev = idx > 0 ? HEADERS_LEARN_DATA[idx - 1] : null;
    const next = idx < HEADERS_LEARN_DATA.length - 1 ? HEADERS_LEARN_DATA[idx + 1] : null;

    return (
      <div className="space-y-6">
        <Link
          to="/learn"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Learn Hub
        </Link>

        <div className="hg-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{item.headerName}</h1>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1">
                RBSA Weight: {item.weight}%
              </p>
            </div>
            <a
              href={item.mdnUrl}
              target="_blank"
              rel="noreferrer"
              className="hg-btn-secondary px-3 py-1.5 text-xs"
            >
              MDN Docs <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-300">{item.summary}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700">
              <h3 className="text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-1">
                Threats Mitigated
              </h3>
              <p className="text-sm text-slate-800 dark:text-slate-200">{item.attackMitigated}</p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700">
              <h3 className="text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-1">
                Scoring Rubric (q)
              </h3>
              <p className="text-sm text-slate-800 dark:text-slate-200">{item.scoringRubric}</p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-1.5">
              Recommended Value
            </h3>
            <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-emerald-300 text-xs font-mono overflow-x-auto">
              {item.recommendedValue}
            </pre>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase text-slate-600 dark:text-slate-400">
              Server & Edge Snippets
            </h3>
            {Object.entries(item.snippets).map(([platform, code]) => (
              <div key={platform} className="rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden">
                <div className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border-b border-slate-300 dark:border-slate-700 text-xs font-semibold uppercase text-slate-700 dark:text-slate-200">
                  {platform}
                </div>
                <pre className="p-3 bg-slate-950 text-slate-100 text-xs font-mono whitespace-pre-wrap break-all">
                  {code}
                </pre>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          {prev ? (
            <Link
              to={`/learn/${prev.slug}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> {prev.headerName}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              to={`/learn/${next.slug}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {next.headerName} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const filtered = HEADERS_LEARN_DATA.filter((item) => {
    if (!q) return true;
    return (
      item.headerName.toLowerCase().includes(q) ||
      item.attackMitigated.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold mb-2">
            <BookOpen className="w-3.5 h-3.5" /> Security Header Reference
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Learn Hub</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Explore all 9 evaluated security controls, attack mitigations, and OWASP/MDN configurations.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search headers or threats (e.g. XSS)..."
            className="hg-input pl-10"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="hg-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No header guides match &quot;{query}&quot;.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <Link
              key={item.slug}
              to={`/learn/${item.slug}`}
              className="hg-card-hover p-5 flex flex-col justify-between gap-3 group"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                    {item.headerName}
                  </h2>
                  <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold">
                    {item.weight}%
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">{item.summary}</p>
              </div>
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                Read guide <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
