import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { labelApi } from '../api/endpoints';
import LabelCard from '../components/LabelCard';

export default function LabelTool() {
  const queryClient = useQueryClient();

  const queueQuery = useQuery({
    queryKey: ['label-queue'],
    queryFn: labelApi.queue
  });

  const statsQuery = useQuery({
    queryKey: ['label-stats'],
    queryFn: labelApi.stats
  });

  const submitMutation = useMutation({
    mutationFn: labelApi.submit,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['label-queue'] });
      queryClient.invalidateQueries({ queryKey: ['label-stats'] });
    }
  });

  const queue = queueQuery.data?.items || [];
  const stats = statsQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Blind Labeling Tool</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Annotate ground-truth risk labels from raw HTTP headers without seeing RBSA scores.
        </p>
      </div>

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="hg-card p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Total Labels</div>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.totalLabels}</div>
          </div>
          <div className="hg-card p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Unique Scans Labeled</div>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.uniqueScansLabeled}</div>
          </div>
          <div className="hg-card p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Double-Labeled Pairs</div>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.doubleLabeledScans}</div>
          </div>
          <div className="hg-card p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Cohen&apos;s Kappa (κ)</div>
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {stats.kappa !== null ? stats.kappa : 'N/A'}
            </div>
          </div>
        </div>
      )}

      {queueQuery.isLoading ? (
        <div className="p-8 text-center text-slate-500 dark:text-slate-400">Loading labeling queue...</div>
      ) : queue.length === 0 ? (
        <div className="hg-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No unlabeled completed scans remaining in your queue.
        </div>
      ) : (
        <LabelCard
          item={queue[0]}
          onSubmit={(payload) => submitMutation.mutate(payload)}
          submitting={submitMutation.isPending}
        />
      )}
    </div>
  );
}
