import { useQuery } from '@tanstack/react-query';
import { scanApi } from '../api/endpoints';

export function useScanPolling(scanId) {
  return useQuery({
    queryKey: ['scan', scanId],
    queryFn: () => scanApi.getById(scanId),
    enabled: Boolean(scanId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === 'done' || status === 'failed') return false;
      return 1000;
    }
  });
}
