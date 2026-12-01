import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { batchApi } from '../api/endpoints';
import { RiskPieChart, AdoptionBarChart } from '../components/Charts';
import DataTable from '../components/DataTable';
import RiskBadge from '../components/RiskBadge';

export default function BatchDashboard() {
  const queryClient = useQueryClient();
  const [file, setFile] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('corporate');
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [uploadError, setUploadError] = useState('');

  const batchesQuery = useQuery({
    queryKey: ['batches'],
    queryFn: batchApi.list
  });

  const activeBatchId = selectedBatchId || batchesQuery.data?.items?.[0]?.id;

  const statsQuery = useQuery({
    queryKey: ['batch-stats', activeBatchId],
    queryFn: () => batchApi.getById(activeBatchId),
    enabled: Boolean(activeBatchId),
    refetchInterval: (q) => (q.state.data?.batch?.status === 'done' ? false : 2500)
  });

  const uploadMutation = useMutation({
    mutationFn: batchApi.uploadCsv,
    onSuccess: (res) => {
      setSelectedBatchId(res.batchId);
      setFile(null);
      setName('');
      queryClient.invalidateQueries({ queryKey: ['batches'] });
    },
    onError: (err) => {
      setUploadError(err.response?.data?.error || 'CSV upload failed');
    }
  });

  const handleUpload = (e) => {
    e.preventDefault();
    setUploadError('');
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', name || file.name);
    formData.append('category', category);
    uploadMutation.mutate(formData);
  };

  const stats = statsQuery.data;
  const adoptionData = Object.entries(stats?.summary?.headerAdoption || {}).map(([k, v]) => ({
    name: k.toUpperCase(),
    value: v
  }));
  const misconfigData = (stats?.summary?.topMisconfigurations || []).map((m) => ({
    name: m.id.replace(/_/g, ' '),
    value: m.count
  }));

  const progressPct = stats?.progress?.total
    ? Math.round((stats.progress.completed / stats.progress.total) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Batch Scan Dashboard</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Upload a CSV of authorized origins (`url,category`) to queue multi-site scans.</p>
      </div>

      <form
        onSubmit={handleUpload}
        className="hg-card p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Batch Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="University Cohort 1"
            className="hg-input py-2"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Default Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="hg-input py-2"
          >
            <option value="corporate">Corporate</option>
            <option value="education">Education</option>
            <option value="ecommerce">Ecommerce</option>
            <option value="government">Government</option>
            <option value="healthcare">Healthcare</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">CSV File</label>
          <input
            type="file"
            accept=".csv,text/csv"
            required
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full text-xs text-slate-600 dark:text-slate-300"
          />
        </div>
        <button
          type="submit"
          disabled={!file || uploadMutation.isPending}
          className="hg-btn-primary"
        >
          <Upload className="w-4 h-4" />
          {uploadMutation.isPending ? 'Uploading...' : 'Queue Batch'}
        </button>
        {uploadError && <p className="md:col-span-4 text-xs text-red-600">{uploadError}</p>}
      </form>

      {(batchesQuery.data?.items || []).length > 0 && (
        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Select Batch:</label>
          <select
            value={activeBatchId || ''}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="hg-input w-auto py-1.5"
          >
            {batchesQuery.data.items.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.totalCount} sites - {b.status})
              </option>
            ))}
          </select>
        </div>
      )}

      {stats && (
        <>
          <div className="hg-card p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
              <span>
                Batch Progress: {stats.progress.completed} / {stats.progress.total}
              </span>
              <span>{progressPct}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <RiskPieChart distribution={stats.summary.riskDistribution} />
            <AdoptionBarChart title="Header Adoption Count" data={adoptionData} />
            <AdoptionBarChart title="Top Misconfigurations" data={misconfigData} />
          </div>

          <DataTable
            columns={[
              { key: 'url', label: 'URL' },
              { key: 'category', label: 'Category' },
              { key: 'status', label: 'Status' },
              { key: 'score', label: 'Score', render: (r) => (typeof r.score === 'number' ? `${r.score}/100` : '-') },
              { key: 'riskClass', label: 'Risk', render: (r) => (r.riskClass ? <RiskBadge riskClass={r.riskClass} /> : '-') }
            ]}
            rows={stats.scans || []}
          />
        </>
      )}
    </div>
  );
}
