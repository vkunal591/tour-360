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
    queryFn: async () => (await apiClient.get<BannerRow[]>('/api/v1/cms/banners')).data,
  });

  const couponsQuery = useQuery({
    queryKey: ['admin', 'coupons'],
    enabled,
    queryFn: async () => (await apiClient.get<CouponRow[]>(ENDPOINTS.ADMIN.COUPONS)).data,
  });

  return {
    banners: bannersQuery.data ?? [],
    loadingBanners: bannersQuery.isLoading,
    coupons: couponsQuery.data ?? [],
    loadingCoupons: couponsQuery.isLoading,
  };
}
