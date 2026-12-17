'use client';

import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import type { CommissionRow, PaymentRow, PayoutRow, RefundRow } from './finance.model';

export function useAdminFinanceQueries(accessToken: string | null) {
  const enabled = Boolean(accessToken);

  const commissionsQuery = useQuery({
    queryKey: ['admin', 'commissions'],
    enabled,
    queryFn: async () => (await apiClient.get<CommissionRow[]>(ENDPOINTS.ADMIN.COMMISSIONS)).data,
  });

  const paymentsQuery = useQuery({
    queryKey: ['admin', 'payments'],
    enabled,
    queryFn: async () => (await apiClient.get<PaymentRow[]>(ENDPOINTS.ADMIN.PAYMENTS)).data,
  });

  const refundsQuery = useQuery({
    queryKey: ['admin', 'refunds'],
    enabled,
    queryFn: async () => (await apiClient.get<RefundRow[]>(ENDPOINTS.ADMIN.REFUNDS)).data,
  });

  const payoutsQuery = useQuery({
    queryKey: ['admin', 'payouts'],
    enabled,
    queryFn: async () => (await apiClient.get<PayoutRow[]>(ENDPOINTS.ADMIN.PAYOUTS)).data,
  });

  return {
    rows: commissionsQuery.data ?? [],
    payments: paymentsQuery.data ?? [],
    refunds: refundsQuery.data ?? [],
    payouts: payoutsQuery.data ?? [],
    isLoading: commissionsQuery.isLoading || refundsQuery.isLoading || payoutsQuery.isLoading,
    error: commissionsQuery.isError ? commissionsQuery.error : refundsQuery.isError ? refundsQuery.error : payoutsQuery.isError ? payoutsQuery.error : null,
    refetch: () => Promise.all([commissionsQuery.refetch(), paymentsQuery.refetch(), refundsQuery.refetch(), payoutsQuery.refetch()]),
  };
}
