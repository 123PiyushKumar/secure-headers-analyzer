/**
 * Letter-grade helper mapped to MDN-style bands on HeaderGuard's 0–100 scale.
 * Note: HeaderGuard caps at 100 (unlike MDN Observatory's 145-point bonus scale),
 * so 100 maps directly to A+. Do not change this cap without updating scoring.js.
 */
export const GRADE_BANDS = [
  { grade: 'A+', min: 97, max: 100, label: 'Exemplary', color: '#10b981', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800' },
  { grade: 'A', min: 93, max: 96, label: 'Strong', color: '#10b981', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800' },
  { grade: 'A-', min: 86, max: 92, label: 'Very Good', color: '#22c55e', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800' },
  { grade: 'B+', min: 80, max: 85, label: 'Good', color: '#84cc16', badgeClass: 'bg-lime-50 text-lime-800 border-lime-300 dark:bg-lime-950/60 dark:text-lime-300 dark:border-lime-800' },
  { grade: 'B', min: 73, max: 79, label: 'Above Average', color: '#eab308', badgeClass: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800' },
  { grade: 'B-', min: 66, max: 72, label: 'Fair', color: '#eab308', badgeClass: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800' },
  { grade: 'C+', min: 60, max: 65, label: 'Moderate', color: '#f59e0b', badgeClass: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800' },
  { grade: 'C', min: 53, max: 59, label: 'Needs Hardening', color: '#f97316', badgeClass: 'bg-orange-50 text-orange-800 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800' },
  { grade: 'C-', min: 46, max: 52, label: 'Weak', color: '#f97316', badgeClass: 'bg-orange-50 text-orange-800 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800' },
  { grade: 'D+', min: 40, max: 45, label: 'Poor', color: '#ef4444', badgeClass: 'bg-red-50 text-red-800 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800' },
  { grade: 'D', min: 33, max: 39, label: 'Very Poor', color: '#ef4444', badgeClass: 'bg-red-50 text-red-800 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800' },
  { grade: 'D-', min: 25, max: 32, label: 'Deficient', color: '#dc2626', badgeClass: 'bg-red-50 text-red-800 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800' },
  { grade: 'F', min: 0, max: 24, label: 'Critical Exposure', color: '#dc2626', badgeClass: 'bg-red-50 text-red-800 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800' }
];

export function getLetterGrade(score) {
  if (typeof score !== 'number' || Number.isNaN(score)) {
    return { grade: '-', label: 'Unscored', color: '#64748b', badgeClass: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' };
  }
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  for (const band of GRADE_BANDS) {
    if (clamped >= band.min) return band;
  }
  return GRADE_BANDS[GRADE_BANDS.length - 1];
}
