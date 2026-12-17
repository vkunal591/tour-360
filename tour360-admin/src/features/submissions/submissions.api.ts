'use client';

import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS, QUERY_KEYS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import type { GeoNode } from '@/features/branches/branches.model';
import type { ApprovalLogRow, BranchSubmissionsPayload, SubmissionItem } from './submissions.model';

export function useAdminSubmissionsQueries(accessToken: string | null) {
  const enabled = Boolean(accessToken);

  const items = useQuery({
    queryKey: QUERY_KEYS.adminSubmissions(),
    enabled,
    queryFn: async () => (await apiClient.get<SubmissionItem[]>(ENDPOINTS.ADMIN.SUBMISSIONS)).data,
  });

  const logs = useQuery({
    queryKey: ['admin', 'approval-logs'],
    enabled,
    queryFn: async () => (await apiClient.get<ApprovalLogRow[]>(ENDPOINTS.ADMIN.APPROVAL_LOGS)).data,
  });

  return {
    items: items.data ?? [],
    isLoading: items.isLoading,
    error: items.isError ? items.error : null,
    refetch: items.refetch,
    approvalLogs: logs.data ?? [],
    loadingLogs: logs.isLoading,
  };
}

export function useBranchSubmissionsQueries(accessToken: string | null) {
  const enabled = Boolean(accessToken);

  const submissions = useQuery({
    queryKey: QUERY_KEYS.branchSubmissions(),
    enabled,
    queryFn: async () =>
      (await apiClient.get<BranchSubmissionsPayload>(ENDPOINTS.BRANCH.SUBMISSIONS)).data,
  });

  const destinations = useQuery({
    queryKey: ['discovery', 'destinations-options'],
    enabled,
    queryFn: async () =>
      (await apiClient.get<Array<{ id: string; name: string }>>(ENDPOINTS.DISCOVERY.DESTINATIONS))
        .data,
  });

  const geoNodes = useQuery({
    queryKey: ['geo', 'hierarchy'],
    enabled,
    queryFn: async () => (await apiClient.get<GeoNode[]>(ENDPOINTS.GEO.HIERARCHY)).data,
  });

  return {
    data: submissions.data,
    isLoading: submissions.isLoading,
    error: submissions.isError ? submissions.error : null,
    refetch: submissions.refetch,
    destinations: destinations.data ?? [],
    geoNodes: geoNodes.data ?? [],
  };
}
