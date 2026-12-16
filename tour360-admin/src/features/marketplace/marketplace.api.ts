'use client';

import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import type {
  AdminOrderRow,
  AdminProductRow,
  BranchInventoryRow,
  BranchOrderRow,
  MarketplaceBranchOption,
  MarketplaceDestinationOption,
} from './marketplace.model';

export function useAdminMarketplaceQueries(accessToken: string | null) {
  const enabled = Boolean(accessToken);

  const productsQuery = useQuery({
    queryKey: ['admin', 'products'],
    enabled,
    queryFn: async () => (await apiClient.get<AdminProductRow[]>(ENDPOINTS.ADMIN.PRODUCTS)).data,
  });

  const ordersQuery = useQuery({
    queryKey: ['admin', 'orders'],
    enabled,
    queryFn: async () => (await apiClient.get<AdminOrderRow[]>(ENDPOINTS.ADMIN.ORDERS)).data,
  });

  const destinationsQuery = useQuery({
    queryKey: ['admin', 'destinations'],
    enabled,
    queryFn: async () =>
      (await apiClient.get<MarketplaceDestinationOption[]>(ENDPOINTS.ADMIN.DESTINATIONS)).data,
  });

  const branchesQuery = useQuery({
    queryKey: ['admin', 'branches'],
    enabled,
    queryFn: async () =>
      (await apiClient.get<MarketplaceBranchOption[]>(ENDPOINTS.ADMIN.BRANCHES)).data,
  });

  return {
    products: productsQuery.data ?? [],
    loadingProds: productsQuery.isLoading,
    orders: ordersQuery.data ?? [],
    loadingOrders: ordersQuery.isLoading,
    destinations: destinationsQuery.data ?? [],
    branches: branchesQuery.data ?? [],
  };
}

export function useBranchOrdersQueries(accessToken: string | null) {
  const enabled = Boolean(accessToken);

  const inventoryQuery = useQuery({
    queryKey: ['branch', 'inventory'],
    enabled,
    queryFn: async () => (await apiClient.get<BranchInventoryRow[]>(ENDPOINTS.BRANCH.INVENTORY)).data,
  });

  const ordersQuery = useQuery({
    queryKey: ['branch', 'orders'],
    enabled,
    queryFn: async () => (await apiClient.get<BranchOrderRow[]>(ENDPOINTS.BRANCH.ORDERS)).data,
  });

  return {
    inventory: inventoryQuery.data ?? [],
    loadingInv: inventoryQuery.isLoading,
    orders: ordersQuery.data ?? [],
    loadingOrders: ordersQuery.isLoading,
  };
}
