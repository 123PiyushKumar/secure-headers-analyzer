import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, AlertTriangle, Pause, Play, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import RiskBadge from '../components/RiskBadge';
import { getLetterGrade } from '../utils/grade';

const monitorApi = {
  list: () => api.get('/monitors').then((r) => r.data),
  create: (payload) => api.post('/monitors', payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/monitors/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/monitors/${id}`).then((r) => r.data),
  runNow: (id) => api.post(`/monitors/${id}/run`).then((r) => r.data)
};

export default function Monitoring() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [url, setUrl] = useState('');
  const [label, setLabel] = useState('');
  const [frequency, setFrequency] = useState('daily');
  const [alertEmail, setAlertEmail] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const monitorsQuery = useQuery({
    queryKey: ['monitors'],
    queryFn: monitorApi.list
  });

  const createMutation = useMutation({
    mutationFn: monitorApi.create,
    onSuccess: () => {
      setUrl('');
      setLabel('');
      setAlertEmail('');
      setAuthorized(false);
      setErrorMsg('');
      queryClient.invalidateQueries({ queryKey: ['monitors'] });
    },
    onError: (err) => {
      setErrorMsg(err.response?.data?.error || 'Failed to add monitor');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => monitorApi.update(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['monitors'] })
  });

  const deleteMutation = useMutation({
    mutationFn: monitorApi.remove,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['monitors'] })
  });

  const runMutation = useMutation({
    mutationFn: monitorApi.runNow,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['monitors'] });
      navigate(`/scans/${res.scanId}`);
    },
    onError: (err) => {
      setErrorMsg(err.response?.data?.error || 'Failed to trigger monitor scan');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!authorized) {
      setErrorMsg('You must confirm authorization to monitor this site.');
      return;
    }
    createMutation.mutate({
      url: url.trim(),
      label: label.trim(),
      frequency,
      alertEmail: alertEmail.trim(),
      authorized: true
    });
  };

  const monitors = monitorsQuery.data?.items || [];

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold mb-2">
          <Activity className="w-3.5 h-3.5" /> Regression Tracking
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Site Monitoring</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Track target URLs for header regressions (score drop ≥ 10 points or risk class worsening)
          with manual Run-Now checks.
        </p>
      </div>

      <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-200">
        <strong>Note:</strong> Automated BullMQ cron scheduling and email sending are not enabled in
        this build — <code>alertEmail</code> is stored for reference only, and checks run when you
        click <strong>Run now</strong>. Only Daily / Weekly cadence is offered to avoid hammering
        target sites.
      </div>

      <form
        onSubmit={handleSubmit}
        className="hg-card p-5 sm:p-6 space-y-4"
      >
        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Target URL
            </label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="hg-input py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Frequency
            </label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className="hg-input py-2"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Alert Email (stored only)
            </label>
            <input
              type="email"
              value={alertEmail}
              onChange={(e) => setAlertEmail(e.target.value)}
              placeholder="sec@example.com"
              className="hg-input py-2"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={authorized}
              onChange={(e) => setAuthorized(e.target.checked)}
            />
            I confirm I am authorized to monitor and scan this site.
          </label>

          <button
            type="submit"
            disabled={createMutation.isPending}
            className="hg-btn-primary"
          >
            {createMutation.isPending ? 'Adding...' : 'Add Monitor'}
          </button>
        </div>
      </form>

      {monitorsQuery.isLoading ? (
        <div className="p-8 text-center text-sm text-slate-500">Loading monitors...</div>
      ) : monitors.length === 0 ? (
        <div className="hg-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No monitored sites yet. Add one above to track header posture changes.
        </div>
      ) : (
        <div className="space-y-3">
          {monitors.map((m) => {
            const gradeInfo = getLetterGrade(m.lastScore);
            return (
              <div
                key={m.id}
                className="hg-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 break-all">
                      {m.url}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold uppercase ${
                        m.active
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                          : 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                      }`}
                    >
                      {m.active ? `Active (${m.frequency})` : 'Paused'}
                    </span>
                    {m.regression?.detected && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border border-red-300 dark:border-red-800 bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300 text-xs font-bold">
                        <AlertTriangle className="w-3.5 h-3.5" /> Regression Detected
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
                    {typeof m.lastScore === 'number' ? (
                      <>
                        <span className={`px-1.5 py-0.5 rounded border font-bold ${gradeInfo.badgeClass}`}>
                          {gradeInfo.grade}
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          Last Score: {m.lastScore}/100
                        </span>
                        {m.lastRiskClass && <RiskBadge riskClass={m.lastRiskClass} />}
                      </>
                    ) : (
                      <span>Not scanned yet</span>
                    )}

                    {m.lastScanId && (
                      <Link
                        to={`/scans/${m.lastScanId}`}
                        className="text-emerald-700 dark:text-emerald-400 font-semibold underline"
                      >
                        View Last Scan
                      </Link>
                    )}

                    {m.regression?.detected && m.regression.reason && (
                      <span className="text-red-700 dark:text-red-300">{m.regression.reason}</span>
                    )}

                    {m.lastError && (
                      <span className="text-red-600 dark:text-red-400">Last error: {m.lastError}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => runMutation.mutate(m.id)}
                    disabled={runMutation.isPending}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-emerald-700"
                  >
                    <Play className="w-3.5 h-3.5" /> Run now
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateMutation.mutate({ id: m.id, payload: { active: !m.active } })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Pause className="w-3.5 h-3.5" /> {m.active ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(m.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-300 dark:border-red-900 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                    aria-label="Delete monitor"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
