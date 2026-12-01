import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight } from 'lucide-react';

export default function LearnHeader() {
  return (
    <div className="mt-5 p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start sm:items-center gap-3">
        <span className="p-2 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-emerald-400 shrink-0">
          <BookOpen className="w-4 h-4" />
        </span>
        <div>
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Header Reference &amp; Threat Models
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Browse OWASP/MDN recommendations with Nginx, Apache, and Cloudflare examples.
          </div>
        </div>
      </div>
      <Link to="/learn" className="hg-btn-secondary text-xs shrink-0">
        Open Learn Hub <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}
