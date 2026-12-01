import { useParams, Link } from 'react-router-dom';
import { Download, AlertCircle, ArrowLeft, Info, Wrench } from 'lucide-react';
import { useScanPolling } from '../hooks/useScanPolling';
import { downloadBlob } from '../api/endpoints';
import ProgressSteps from '../components/ProgressSteps';
import ScoreGauge from '../components/ScoreGauge';
import HeaderCard from '../components/HeaderCard';
import FindingList from '../components/FindingList';
import RiskBadge from '../components/RiskBadge';
import CspAnalysis from '../components/CspAnalysis';
import HstsAnalysis from '../components/HstsAnalysis';

const HEADER_CARDS = [
  { key: 'csp', title: 'Content-Security-Policy', rawKey: 'content-security-policy' },
  { key: 'hsts', title: 'Strict-Transport-Security', rawKey: 'strict-transport-security' },
  { key: 'httpsRedirect', title: 'HTTP to HTTPS Redirect', rawKey: null },
  { key: 'xfo', title: 'X-Frame-Options / frame-ancestors', rawKey: 'x-frame-options' },
  { key: 'xcto', title: 'X-Content-Type-Options', rawKey: 'x-content-type-options' },
  { key: 'referrer', title: 'Referrer-Policy', rawKey: 'referrer-policy' },
  { key: 'permissions', title: 'Permissions-Policy', rawKey: 'permissions-policy' },
  { key: 'coop', title: 'Cross-Origin-Opener-Policy', rawKey: 'cross-origin-opener-policy' },
  { key: 'corp', title: 'Cross-Origin-Resource-Policy', rawKey: 'cross-origin-resource-policy' }
];

export default function ScanResult() {
  const { id } = useParams();
  const { data: scan, isLoading, isError, error } = useScanPolling(id);

  if (isLoading) {
    return (
      <div className="hg-card p-10 text-center text-sm text-slate-500 dark:text-slate-400 animate-pulse">
        Loading scan {id}...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 rounded-xl p-6 text-red-800 dark:text-red-200 text-sm">
        {error?.response?.data?.error || 'Could not load scan result.'}
      </div>
    );
  }

  if (!scan) return null;

  if (scan.status === 'queued' || scan.status === 'running') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white break-all">
            Scanning {scan.url}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Polling every second until header inspection completes...
          </p>
        </div>
        <ProgressSteps currentStep={scan.progressStep || scan.status} />
      </div>
    );
  }

  if (scan.status === 'failed') {
    return (
      <div className="hg-card border-red-300 dark:border-red-900 p-6 space-y-4">
        <div className="flex items-center gap-2 text-red-700 dark:text-red-400 font-bold text-lg">
          <AlertCircle className="w-5 h-5" />
          Scan Failed
        </div>
        <p className="text-sm text-slate-700 dark:text-slate-300">{scan.error || 'Unknown scanning error'}</p>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Scan another URL
        </Link>
      </div>
    );
  }

  const headers = scan.headers || {};
  const headerScores = scan.headerScores || {};

  return (
    <div className="space-y-7">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="min-w-0">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 mb-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> New Scan
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white break-all tracking-tight">
            {scan.url}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono">
              {scan.rulesVersion}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700">
              Consistency: {typeof scan.consistency === 'number' ? `${Math.round(scan.consistency * 100)}%` : 'N/A'}
            </span>
            <span>{new Date(scan.createdAt).toLocaleString()}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => downloadBlob(`/scans/${scan.id}/report.pdf`, `headerguard-${scan.id}.pdf`)}
            className="hg-btn-primary text-xs px-4 py-2"
          >
            <Download className="w-4 h-4" /> PDF Report
          </button>
          <button
            type="button"
            onClick={() => downloadBlob(`/scans/${scan.id}/report.json`, `headerguard-${scan.id}.json`)}
            className="hg-btn-secondary text-xs px-4 py-2"
          >
            <Download className="w-4 h-4" /> JSON
          </button>
          <button
            type="button"
            onClick={() => downloadBlob(`/scans/${scan.id}/fix-all`, `headerguard-fix-all-${scan.id}.json`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-emerald-400 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/60 shadow-sm transition"
          >
            <Wrench className="w-3.5 h-3.5" /> Fix-All Config
          </button>
        </div>
      </div>

      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Disclaimer:</strong> A header score reflects HTTP response header configuration
          only and is <strong>not</strong> a full web security test or penetration test.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ScoreGauge score={scan.score} riskIndex={scan.riskIndex} riskClass={scan.riskClass} />

        <div className="lg:col-span-2 hg-card p-5 sm:p-6 space-y-4">
          <h3 className="font-bold text-slate-900 dark:text-white text-base">
            Summary & Model Predictions
          </h3>

          {scan.overrideReasons?.length > 0 && (
            <div className="p-3.5 rounded-lg bg-orange-50 dark:bg-orange-950/50 border border-orange-300 dark:border-orange-800 text-xs text-orange-950 dark:text-orange-200">
              <strong>Critical Override Applied:</strong> {scan.overrideReasons.join(' ')}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(scan.predictions || []).map((pred) => (
              <div
                key={pred.modelName}
                className="p-3.5 rounded-lg border border-slate-300 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-bold uppercase text-slate-800 dark:text-slate-100">
                    {pred.modelName}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {pred.modelVersion}
                  </div>
                </div>
                <RiskBadge riskClass={pred.predictedClass} />
              </div>
            ))}
          </div>

          {scan.redirectChain?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 mb-2">
                Redirect Chain ({scan.redirectChain.length})
              </h4>
              <ul className="text-xs font-mono text-slate-700 dark:text-slate-300 space-y-1 bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-300 dark:border-slate-800">
                {scan.redirectChain.map((hop, idx) => (
                  <li key={idx} className="break-all">
                    [{hop.statusCode}] {hop.from} → {hop.to}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Per-Header Inspection</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {HEADER_CARDS.map((card) => {
            const rawVal = card.rawKey
              ? headers[card.rawKey]
              : scan.httpsRedirect?.evidence || scan.httpsRedirect?.status;
            return (
              <HeaderCard
                key={card.key}
                title={card.title}
                quality={headerScores[card.key]}
                rawValue={rawVal}
              />
            );
          })}
        </div>
      </section>

      <CspAnalysis csp={scan.parsed?.csp} />
      <HstsAnalysis hsts={scan.parsed?.hsts} />

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Ranked Findings & Copy-Paste Fixes ({scan.findings?.length || 0})
        </h2>
        <FindingList findings={scan.findings} />
      </section>
    </div>
  );
}
