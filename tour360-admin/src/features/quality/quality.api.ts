'use client';

import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import type { BranchScorecard } from './quality.model';

export function useQualityScorecardsQuery(accessToken: string | null) {
  const query = useQuery({
    queryKey: ['admin', 'quality-scorecards'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<{ branches: BranchScorecard[] }>(ENDPOINTS.ADMIN.QUALITY_SCORECARDS)).data,
  });

  return {
    branches: query.data?.branches ?? [],
    isLoading: query.isLoading,
    error: query.isError ? query.error : null,
    refetch: query.refetch,
  };
}
