import RiskBadge from './RiskBadge';
import { getLetterGrade } from '../utils/grade';

export default function ScoreGauge({ score = 0, riskIndex = 100, riskClass = 'critical' }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const gradeInfo = getLetterGrade(clamped);

  return (
    <div className="hg-card p-6 flex flex-col items-center justify-center relative overflow-hidden">
      <div className="relative w-44 h-44 flex items-center justify-center">
        <svg className="w-44 h-44 -rotate-90 drop-shadow-sm" viewBox="0 0 140 140">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            className="stroke-slate-200 dark:stroke-slate-800"
            strokeWidth="11"
          />
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={gradeInfo.color}
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-extrabold text-slate-900 dark:text-white leading-none tracking-tight">
            {gradeInfo.grade}
          </span>
          <span className="text-sm font-bold text-slate-600 dark:text-slate-300 mt-1.5">
            {clamped}/100
          </span>
        </div>
      </div>

      <div className="mt-3 flex flex-col items-center gap-2">
        <RiskBadge riskClass={riskClass} size="lg" />
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          {gradeInfo.label}
        </div>
        <div className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] font-mono text-slate-700 dark:text-slate-300">
          Risk Index R = {riskIndex}
        </div>
      </div>
    </div>
  );
}
