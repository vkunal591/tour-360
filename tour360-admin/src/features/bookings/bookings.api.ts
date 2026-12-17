'use client';

import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import type {
  AdminBookingItem,
  BookingBranchOption,
  BookingGuideOption,
  BranchBookingItem,
} from './bookings.model';

export function useAdminBookingsQueries(accessToken: string | null) {
  const enabled = Boolean(accessToken);

  const bookingsQuery = useQuery({
    queryKey: ['admin', 'bookings'],
    enabled,
    queryFn: async () => (await apiClient.get<AdminBookingItem[]>(ENDPOINTS.ADMIN.BOOKINGS)).data,
  });

  const branchesQuery = useQuery({
    queryKey: ['admin', 'branches'],
    enabled,
    queryFn: async () => (await apiClient.get<BookingBranchOption[]>(ENDPOINTS.ADMIN.BRANCHES)).data,
  });

  return {
    bookings: bookingsQuery.data ?? [],
    isLoading: bookingsQuery.isLoading,
    error: bookingsQuery.isError ? bookingsQuery.error : null,
    refetch: bookingsQuery.refetch,
    branches: branchesQuery.data ?? [],
  };
}

export function useBranchBookingsQueries(accessToken: string | null) {
  const enabled = Boolean(accessToken);

  const bookingsQuery = useQuery({
    queryKey: ['branch', 'bookings'],
    enabled,
    queryFn: async () => (await apiClient.get<BranchBookingItem[]>(ENDPOINTS.BRANCH.BOOKINGS)).data,
  });

  const guidesQuery = useQuery({
    queryKey: ['branch', 'guides'],
    enabled,
    queryFn: async () => (await apiClient.get<BookingGuideOption[]>(ENDPOINTS.BRANCH.GUIDES)).data,
  });

  const guides = guidesQuery.data ?? [];

  return {
    items: bookingsQuery.data ?? [],
    isLoading: bookingsQuery.isLoading,
    error: bookingsQuery.isError ? bookingsQuery.error : null,
    refetch: bookingsQuery.refetch,
    verifiedGuides: guides.filter((g) => g.verificationStatus === 'verified'),
  };
}
