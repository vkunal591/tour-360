'use client';

import { useQuery } from '@tanstack/react-query';
import { AdminRoleRecord, ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import type { BranchOption, EmployeeGeoNode, StaffRow } from './employees.model';

export function useAdminEmployeesQueries(accessToken: string | null) {
  const enabled = Boolean(accessToken);

  const staff = useQuery({
    queryKey: ['admin', 'staff'],
    enabled,
    queryFn: async () => (await apiClient.get<StaffRow[]>(ENDPOINTS.ADMIN.STAFF)).data,
  });

  const roles = useQuery({
    queryKey: ['admin', 'roles'],
    enabled,
    queryFn: async () => (await apiClient.get<AdminRoleRecord[]>(ENDPOINTS.ADMIN.ROLES)).data,
  });

  const branches = useQuery({
    queryKey: ['admin', 'branches'],
    enabled,
    queryFn: async () => (await apiClient.get<BranchOption[]>(ENDPOINTS.ADMIN.BRANCHES)).data,
  });

  const geoNodes = useQuery({
    queryKey: ['geo', 'hierarchy'],
    enabled,
    queryFn: async () => (await apiClient.get<EmployeeGeoNode[]>(ENDPOINTS.GEO.HIERARCHY)).data,
  });

  return {
    staffList: staff.data ?? [],
    isLoading: staff.isLoading,
    error: staff.isError ? staff.error : null,
    refetch: staff.refetch,
    roles: roles.data ?? [],
    branches: branches.data ?? [],
    geoNodes: geoNodes.data ?? [],
  };
}

export function useBranchEmployeesQuery(accessToken: string | null) {
  const query = useQuery({
    queryKey: ['branch', 'employees'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<StaffRow[]>(ENDPOINTS.BRANCH.EMPLOYEES)).data,
  });

  return {
    employees: query.data ?? [],
    isLoading: query.isLoading,
    error: query.isError ? query.error : null,
    refetch: query.refetch,
  };
}
