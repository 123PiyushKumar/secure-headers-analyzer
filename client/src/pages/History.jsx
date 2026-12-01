import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { GitCompare, Search } from 'lucide-react';
import { scanApi } from '../api/endpoints';
import DataTable from '../components/DataTable';
import RiskBadge from '../components/RiskBadge';
import { TrendChart } from '../components/Charts';
import { getLetterGrade } from '../utils/grade';

export default function History() {
  const navigate = useNavigate();
  const [originFilter, setOriginFilter] = useState('');
  const [riskClass, setRiskClass] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['scans-history', originFilter, riskClass],
    queryFn: () =>
      scanApi.list({
        origin: originFilter || undefined,
        riskClass: riskClass || undefined
      })
  });

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleCompare = () => {
    if (selectedIds.length === 2) {
      navigate(`/compare?a=${selectedIds[0]}&b=${selectedIds[1]}`);
    }
  };

  const columns = [
    {
      key: 'select',
      label: 'Compare',
      render: (row) => (
        <input
          type="checkbox"
          checked={selectedIds.includes(row.id)}
          onChange={() => toggleSelect(row.id)}
          className="rounded border-slate-300 dark:border-slate-700 text-emerald-600 focus:ring-emerald-500"
        />
      )
    },
    {
      key: 'url',
      label: 'Target URL',
      render: (row) => (
        <Link
          to={`/scans/${row.id}`}
          className="font-semibold text-slate-900 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline"
        >
          {row.url}
        </Link>
      )
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-medium capitalize">
          {row.status}
        </span>
      )
    },
    {
      key: 'score',
      label: 'Score',
      render: (row) => (typeof row.score === 'number' ? `${row.score}/100` : '-')
    },
    {
      key: 'grade',
      label: 'Grade',
      render: (row) => {
        if (typeof row.score !== 'number') return '-';
        const g = getLetterGrade(row.score);
        return (
          <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-bold ${g.badgeClass}`}>
            {g.grade}
          </span>
        );
      }
    },
    {
      key: 'riskClass',
      label: 'Risk',
      render: (row) => (row.riskClass ? <RiskBadge riskClass={row.riskClass} /> : '-')
    },
    {
      key: 'createdAt',
      label: 'Scanned At',
      render: (row) => new Date(row.createdAt).toLocaleString()
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Scan History
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Filter past scans or select any two scans to compare header changes.
          </p>
        </div>
        <button
          onClick={handleCompare}
          disabled={selectedIds.length !== 2}
          className="hg-btn-primary text-xs sm:text-sm"
        >
          <GitCompare className="w-4 h-4" />
          Compare Selected ({selectedIds.length}/2)
        </button>
      </div>

      <div className="hg-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={originFilter}
            onChange={(e) => setOriginFilter(e.target.value)}
            placeholder="Search by domain..."
            className="hg-input pl-10"
          />
        </div>
        <select
          value={riskClass}
          onChange={(e) => setRiskClass(e.target.value)}
          className="hg-input sm:w-52"
        >
          <option value="">All Risk Levels</option>
          <option value="low">Low</option>
          <option value="moderate">Moderate</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
      </div>

      {data?.items?.length > 1 && <TrendChart scans={data.items} />}

      {isLoading ? (
        <div className="hg-card p-10 text-center text-sm text-slate-500 dark:text-slate-400 animate-pulse">
          Loading history...
        </div>
      ) : isError ? (
        <div className="p-6 bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 text-sm">
          Failed to load scan history.
        </div>
      ) : (
        <DataTable columns={columns} rows={data?.items || []} emptyMessage="No scans recorded yet." />
      )}
    </div>
  );
}
