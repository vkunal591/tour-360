'use client';

import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import type { SupportTicketRow } from './support.model';

export function useSupportTicketsQuery(accessToken: string | null) {
  const query = useQuery({
    queryKey: ['admin', 'support-tickets'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<SupportTicketRow[]>(ENDPOINTS.ADMIN.SUPPORT_TICKETS)).data,
  });

  return {
    tickets: query.data ?? [],
    isLoading: query.isLoading,
    error: query.isError ? query.error : null,
    refetch: query.refetch,
  };
}
