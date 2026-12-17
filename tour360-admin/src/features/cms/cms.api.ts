'use client';

import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import type { BannerRow, CouponRow } from './cms.model';

export function useAdminCmsQueries(accessToken: string | null) {
  const enabled = Boolean(accessToken);

  const bannersQuery = useQuery({
    queryKey: ['admin', 'banners'],
    enabled,
    queryFn: async () => (await apiClient.get<BannerRow[]>(ENDPOINTS.ADMIN.BANNERS)).data,
  });

  const couponsQuery = useQuery({
    queryKey: ['admin', 'coupons'],
    enabled,
    queryFn: async () => (await apiClient.get<CouponRow[]>(ENDPOINTS.ADMIN.COUPONS)).data,
  });

  return {
    banners: bannersQuery.data ?? [],
    loadingBanners: bannersQuery.isLoading,
    bannersError: bannersQuery.isError ? bannersQuery.error : null,
    refetchBanners: bannersQuery.refetch,
    coupons: couponsQuery.data ?? [],
    loadingCoupons: couponsQuery.isLoading,
    couponsError: couponsQuery.isError ? couponsQuery.error : null,
    refetchCoupons: couponsQuery.refetch,
  };
}
