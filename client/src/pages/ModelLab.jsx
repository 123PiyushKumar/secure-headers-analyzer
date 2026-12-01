import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Play } from 'lucide-react';
import { modelApi } from '../api/endpoints';
import MetricsTable from '../components/MetricsTable';
import ConfusionMatrix from '../components/ConfusionMatrix';
import { AdoptionBarChart } from '../components/Charts';

export default function ModelLab() {
  const queryClient = useQueryClient();
  const [trainMsg, setTrainMsg] = useState('');
  const [trainError, setTrainError] = useState('');

  const compareQuery = useQuery({
    queryKey: ['models-compare'],
    queryFn: modelApi.compare
  });

  const trainMutation = useMutation({
    mutationFn: modelApi.train,
    onSuccess: (res) => {
      setTrainError('');
      setTrainMsg(
        `Trained ${res.runs?.length || 0} models on ${res.sampleCount || 0} samples (splitHash: ${res.splitHash || 'n/a'})`
      );
      queryClient.invalidateQueries({ queryKey: ['models-compare'] });
    },
    onError: (err) => {
      setTrainMsg('');
      setTrainError(err.response?.data?.error || 'Training failed. Ensure labeled data >= 20 samples and ML service is running.');
    }
  });

  const runs = compareQuery.data?.runs || [];
  const f1ChartData = runs.slice(0, 6).map((r) => ({
    name: r.name.toUpperCase(),
    value: Number(((r.metrics?.f1 || 0) * 100).toFixed(1))
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">H-HSHAF Model Lab</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Measured evaluation metrics for RBSA, Random Forest, XGBoost, PyTorch ABNN, and Hybrid Fusion.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => modelApi.exportDataset()}
            className="hg-btn-secondary text-xs"
          >
            <Download className="w-4 h-4" /> Export Anonymized CSV
          </button>
          <button
            type="button"
            onClick={() => trainMutation.mutate({})}
            disabled={trainMutation.isPending}
            className="hg-btn-primary text-xs"
          >
            <Play className="w-4 h-4" />
            {trainMutation.isPending ? 'Training Pipeline...' : 'Train & Evaluate Models'}
          </button>
        </div>
      </div>

      {trainMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-sm text-emerald-800 dark:text-emerald-200">
          {trainMsg}
        </div>
      )}
      {trainError && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {trainError}
        </div>
      )}

      <MetricsTable runs={runs} />

      {runs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <AdoptionBarChart title="Macro F1 Score (%) by Model" data={f1ChartData} />
          {runs[0]?.metrics?.confusion && (
            <ConfusionMatrix
              title={`Latest Confusion Matrix (${runs[0].name.toUpperCase()})`}
              matrix={runs[0].metrics.confusion}
            />
          )}
        </div>
      )}
    </div>
  );
}
