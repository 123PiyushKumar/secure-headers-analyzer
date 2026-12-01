import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, RefreshCw, Shield } from 'lucide-react';

function generateBrowserNonce() {
  const bytes = new Uint8Array(12);
  window.crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes)).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16);
}

const PRESETS = {
  strict: {
    label: 'Strict (Recommended)',
    defaultSrc: "'self'",
    scriptSrc: "'self'",
    useNonce: true,
    scriptUnsafeInline: false,
    scriptUnsafeEval: false,
    scriptWildcard: false,
    styleSrc: "'self'",
    imgSrc: "'self' data:",
    connectSrc: "'self'",
    objectSrc: "'none'",
    baseUri: "'self'",
    frameAncestors: "'none'",
    upgradeInsecure: true
  },
  spa: {
    label: 'Balanced SPA / API',
    defaultSrc: "'self'",
    scriptSrc: "'self'",
    useNonce: false,
    scriptUnsafeInline: false,
    scriptUnsafeEval: false,
    scriptWildcard: false,
    styleSrc: "'self' 'unsafe-inline'",
    imgSrc: "'self' data: https:",
    connectSrc: "'self' https:",
    objectSrc: "'none'",
    baseUri: "'self'",
    frameAncestors: "'self'",
    upgradeInsecure: true
  },
  legacy: {
    label: 'Legacy Transition (Report-Only first)',
    defaultSrc: "'self' https:",
    scriptSrc: "'self' 'unsafe-inline'",
    useNonce: false,
    scriptUnsafeInline: true,
    scriptUnsafeEval: false,
    scriptWildcard: false,
    styleSrc: "'self' 'unsafe-inline'",
    imgSrc: "'self' data: https:",
    connectSrc: "'self' https:",
    objectSrc: "'none'",
    baseUri: "'self'",
    frameAncestors: "'self'",
    upgradeInsecure: false
  }
};

export default function CspBuilder() {
  const [mode, setMode] = useState('enforcing');
  const [nonce, setNonce] = useState(() => generateBrowserNonce());
  const [cfg, setCfg] = useState(PRESETS.strict);
  const [copied, setCopied] = useState(false);

  const applyPreset = (key) => {
    setCfg(PRESETS[key]);
    if (key === 'legacy') setMode('report-only');
  };

  const warnings = useMemo(() => {
    const list = [];
    if (cfg.scriptUnsafeInline || cfg.scriptSrc.includes("'unsafe-inline'")) {
      list.push("script-src includes 'unsafe-inline', allowing attacker-injected inline scripts to run (caps CSP quality q at 0.3).");
    }
    if (cfg.scriptUnsafeEval || cfg.scriptSrc.includes("'unsafe-eval'")) {
      list.push("script-src includes 'unsafe-eval', permitting eval() / dynamic code execution.");
    }
    if (cfg.scriptWildcard || /\s\*(?:\s|$)/.test(` ${cfg.scriptSrc} `)) {
      list.push('Wildcard (*) in script-src allows loading scripts from any arbitrary origin.');
    }
    if (mode === 'report-only') {
      list.push('Content-Security-Policy-Report-Only logs violations only and does NOT block XSS.');
    }
    return list;
  }, [cfg, mode]);

  const policyValue = useMemo(() => {
    const scriptTokens = [cfg.scriptSrc.trim()];
    if (cfg.useNonce && nonce) scriptTokens.push(`'nonce-${nonce}'`);
    if (cfg.scriptUnsafeInline && !cfg.scriptSrc.includes("'unsafe-inline'")) scriptTokens.push("'unsafe-inline'");
    if (cfg.scriptUnsafeEval && !cfg.scriptSrc.includes("'unsafe-eval'")) scriptTokens.push("'unsafe-eval'");
    if (cfg.scriptWildcard && !cfg.scriptSrc.includes('*')) scriptTokens.push('*');

    const parts = [
      `default-src ${cfg.defaultSrc.trim() || "'self'"}`,
      `script-src ${scriptTokens.filter(Boolean).join(' ')}`,
      `style-src ${cfg.styleSrc.trim() || "'self'"}`,
      `img-src ${cfg.imgSrc.trim() || "'self'"}`,
      `connect-src ${cfg.connectSrc.trim() || "'self'"}`,
      `object-src ${cfg.objectSrc.trim() || "'none'"}`,
      `base-uri ${cfg.baseUri.trim() || "'self'"}`,
      `frame-ancestors ${cfg.frameAncestors.trim() || "'none'"}`
    ];
    if (cfg.upgradeInsecure) parts.push('upgrade-insecure-requests');
    return `${parts.join('; ')};`;
  }, [cfg, nonce]);

  const headerName =
    mode === 'report-only' ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy';
  const fullHeader = `${headerName}: ${policyValue}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullHeader);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold mb-2">
          <Shield className="w-3.5 h-3.5" /> Interactive Policy Composer
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Content-Security-Policy (CSP) Builder
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Start from a preset, toggle enforcing vs report-only, and export a strict CSP aligned with
          HeaderGuard RBSA checks.
        </p>
      </div>

      <div className="hg-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {Object.entries(PRESETS).map(([key, p]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className="hg-btn-secondary px-3 py-1.5 text-xs"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode('enforcing')}
              className={`px-3 py-1.5 ${
                mode === 'enforcing'
                  ? 'bg-slate-900 text-white dark:bg-emerald-600'
                  : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              Enforcing
            </button>
            <button
              type="button"
              onClick={() => setMode('report-only')}
              className={`px-3 py-1.5 ${
                mode === 'report-only'
                  ? 'bg-amber-600 text-white'
                  : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              Report-Only
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          {[
            ['defaultSrc', 'default-src'],
            ['scriptSrc', 'script-src'],
            ['styleSrc', 'style-src'],
            ['imgSrc', 'img-src'],
            ['connectSrc', 'connect-src'],
            ['objectSrc', 'object-src'],
            ['baseUri', 'base-uri'],
            ['frameAncestors', 'frame-ancestors']
          ].map(([field, label]) => (
            <div key={field}>
              <label className="block text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {label}
              </label>
              <input
                type="text"
                value={cfg[field]}
                onChange={(e) => setCfg((prev) => ({ ...prev, [field]: e.target.value }))}
                className="hg-input py-2 text-xs font-mono"
              />
            </div>
          ))}
        </div>

        <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 space-y-3">
          <div className="flex flex-wrap gap-4 text-xs text-slate-700 dark:text-slate-200">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={cfg.useNonce}
                onChange={(e) => setCfg((p) => ({ ...p, useNonce: e.target.checked }))}
              />
              Include example script nonce
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={cfg.scriptUnsafeInline}
                onChange={(e) => setCfg((p) => ({ ...p, scriptUnsafeInline: e.target.checked }))}
              />
              unsafe-inline (script-src)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={cfg.scriptUnsafeEval}
                onChange={(e) => setCfg((p) => ({ ...p, scriptUnsafeEval: e.target.checked }))}
              />
              unsafe-eval (script-src)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={cfg.scriptWildcard}
                onChange={(e) => setCfg((p) => ({ ...p, scriptWildcard: e.target.checked }))}
              />
              Wildcard * (script-src)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={cfg.upgradeInsecure}
                onChange={(e) => setCfg((p) => ({ ...p, upgradeInsecure: e.target.checked }))}
              />
              upgrade-insecure-requests
            </label>
          </div>

          {cfg.useNonce && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span>
                Example browser nonce (via <code>crypto.getRandomValues</code>):{' '}
                <code className="font-mono font-semibold">{nonce}</code> — in production, generate a
                fresh cryptographic nonce per HTTP response on your server.
              </span>
              <button
                type="button"
                onClick={() => setNonce(generateBrowserNonce())}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <RefreshCw className="w-3 h-3" /> New Sample Nonce
              </button>
            </div>
          )}
        </div>

        {warnings.length > 0 && (
          <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 space-y-1.5">
            {warnings.map((w, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-amber-950 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-950 text-slate-100">
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-800 border-b border-slate-700">
            <span className="text-xs font-semibold text-emerald-400">Generated HTTP Header</span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white px-2.5 py-1 rounded hover:bg-slate-700"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Header'}
            </button>
          </div>
          <pre className="p-4 text-xs font-mono whitespace-pre-wrap break-all">{fullHeader}</pre>
        </div>
      </div>
    </div>
  );
}
