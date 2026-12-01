import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

const TABS = [
  { key: 'nginx', label: 'Nginx' },
  { key: 'apache', label: 'Apache' },
  { key: 'iis', label: 'IIS' },
  { key: 'express', label: 'Express (Helmet)' },
  { key: 'cloudflare', label: 'Cloudflare' }
];

export default function FixSnippet({ snippets = {} }) {
  const [activeTab, setActiveTab] = useState('nginx');
  const [copied, setCopied] = useState(false);
  const code = snippets[activeTab] || '# No snippet available';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked in non-HTTPS context
    }
  };

  return (
    <div className="mt-4 border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between gap-2 bg-slate-900 px-3 py-2 border-b border-slate-800">
        <div className="flex items-center gap-1 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition ${
                activeTab === tab.key
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-200 hover:text-white px-2.5 py-1 rounded bg-slate-800 border border-slate-700 hover:bg-slate-700 shrink-0 transition"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="p-3.5 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap text-slate-100">
        {code}
      </pre>
    </div>
  );
}
