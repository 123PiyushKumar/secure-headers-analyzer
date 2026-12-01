import {
  ResponsiveContainer,
  BarChart as RBarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart as RPieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';

const PIE_COLORS = {
  low: '#10b981',
  moderate: '#f59e0b',
  high: '#f97316',
  critical: '#ef4444'
};

export function RiskPieChart({ distribution = {} }) {
  const data = Object.entries(distribution).map(([name, value]) => ({ name, value }));

  return (
    <div className="hg-card p-4 h-72">
      <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">Risk Class Distribution</h4>
      <ResponsiveContainer width="100%" height="88%">
        <RPieChart>
          <Pie data={data} dataKey="value" nameKey="name" outerRadius={80} label>
            {data.map((entry) => (
              <Cell key={entry.name} fill={PIE_COLORS[entry.name] || '#64748b'} />
            ))}
          </Pie>
          <Tooltip />
        </RPieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AdoptionBarChart({ title, data = [] }) {
  return (
    <div className="hg-card p-4 h-72">
      <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">{title}</h4>
      <ResponsiveContainer width="100%" height="88%">
        <RBarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="value" fill="#0f172a" radius={[4, 4, 0, 0]} />
        </RBarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendChart({ scans = [] }) {
  const data = [...scans]
    .filter((s) => typeof s.score === 'number')
    .reverse()
    .map((s) => ({
      date: new Date(s.createdAt).toLocaleDateString(),
      score: s.score
    }));

  if (data.length === 0) return null;

  return (
    <div className="hg-card p-4 h-64">
      <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">Security Score Trend</h4>
      <ResponsiveContainer width="100%" height="85%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Line type="monotone" dataKey="score" stroke="#10b981" strokeWidth={2} dot />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
