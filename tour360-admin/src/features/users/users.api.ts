'use client';

import { useQuery } from '@tanstack/react-query';
import { AdminRoleRecord, ENDPOINTS, QUERY_KEYS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import type {
  CustomerDetail,
  CustomerRow,
  DirectoryUserRow,
  UserBranchOption,
} from './users.model';

export function useAdminCustomersQueries(accessToken: string | null, inspectId: string | null) {
  const customersQuery = useQuery({
    queryKey: ['admin', 'customers'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<CustomerRow[]>(ENDPOINTS.ADMIN.CUSTOMERS)).data,
  });

  const detailQuery = useQuery({
    queryKey: ['admin', 'customers', 'detail', inspectId],
    enabled: Boolean(accessToken && inspectId),
    queryFn: async () =>
      (await apiClient.get<CustomerDetail>(ENDPOINTS.ADMIN.CUSTOMER_DETAIL(inspectId!))).data,
  });

  return {
    customers: customersQuery.data ?? [],
    isLoading: customersQuery.isLoading,
    error: customersQuery.isError ? customersQuery.error : null,
    refetch: customersQuery.refetch,
    customerDetail: detailQuery.data,
    loadingDetail: detailQuery.isLoading,
  };
}

export function useAdminUsersDirectoryQueries(accessToken: string | null) {
  const enabled = Boolean(accessToken);

  const usersQuery = useQuery({
    queryKey: ['admin', 'users'],
    enabled,
    queryFn: async () => (await apiClient.get<DirectoryUserRow[]>(ENDPOINTS.ADMIN.USERS)).data,
  });

  const rolesQuery = useQuery({
    queryKey: ['admin', 'roles'],
    enabled,
    queryFn: async () => (await apiClient.get<AdminRoleRecord[]>(ENDPOINTS.ADMIN.ROLES)).data,
  });

  const branchesQuery = useQuery({
    queryKey: ['admin', 'branches'],
    enabled,
    queryFn: async () => (await apiClient.get<UserBranchOption[]>(ENDPOINTS.ADMIN.BRANCHES)).data,
  });

  return {
    users: usersQuery.data ?? [],
    isLoading: usersQuery.isLoading,
    error: usersQuery.isError ? usersQuery.error : null,
    refetch: usersQuery.refetch,
    roles: rolesQuery.data ?? [],
    branches: branchesQuery.data ?? [],
  };
}

export function useAdminRolesQuery(accessToken: string | null) {
  const query = useQuery({
    queryKey: QUERY_KEYS.adminRoles,
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<AdminRoleRecord[]>(ENDPOINTS.ADMIN.ROLES)).data,
  });

  return {
    liveRoles: query.data ?? [],
    isLoading: query.isLoading,
    error: query.isError ? query.error : null,
    refetch: query.refetch,
  };
}
