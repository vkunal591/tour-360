'use client';

import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import type { GuideBranchOption, GuideDestinationOption, GuideRecord } from './guides.model';

export function useAdminGuidesQueries(accessToken: string | null) {
  const enabled = Boolean(accessToken);

  const guidesQuery = useQuery({
    queryKey: ['admin', 'guides'],
    enabled,
    queryFn: async () => (await apiClient.get<GuideRecord[]>(ENDPOINTS.ADMIN.GUIDES)).data,
  });

  const branchesQuery = useQuery({
    queryKey: ['admin', 'branches'],
    enabled,
    queryFn: async () => (await apiClient.get<GuideBranchOption[]>(ENDPOINTS.ADMIN.BRANCHES)).data,
  });

  return {
    guides: guidesQuery.data ?? [],
    isLoading: guidesQuery.isLoading,
    error: guidesQuery.isError ? guidesQuery.error : null,
    refetch: guidesQuery.refetch,
    branches: branchesQuery.data ?? [],
  };
}

export function useBranchGuidesQueries(accessToken: string | null) {
  const enabled = Boolean(accessToken);

  const guidesQuery = useQuery({
    queryKey: ['branch', 'guides'],
    enabled,
    queryFn: async () => (await apiClient.get<GuideRecord[]>(ENDPOINTS.BRANCH.GUIDES)).data,
  });

  const destinationsQuery = useQuery({
    queryKey: ['discovery', 'destinations-list'],
    enabled,
    queryFn: async () => (await apiClient.get<GuideDestinationOption[]>(ENDPOINTS.DISCOVERY.DESTINATIONS)).data,
  });

  return {
    guides: guidesQuery.data ?? [],
    isLoading: guidesQuery.isLoading,
    error: guidesQuery.isError ? guidesQuery.error : null,
    refetch: guidesQuery.refetch,
    destinations: destinationsQuery.data ?? [],
  };
}
