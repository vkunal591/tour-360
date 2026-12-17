'use client';

import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import type {
  BranchFormState,
  BranchRow,
  FranchiseFormState,
  FranchiseRow,
  GeoFormState,
  GeoNode,
} from './branches.model';

export function useBranchesQueries(accessToken: string | null) {
  const enabled = Boolean(accessToken);

  const branches = useQuery({
    queryKey: ['admin', 'branches'],
    enabled,
    queryFn: async () => (await apiClient.get<BranchRow[]>(ENDPOINTS.ADMIN.BRANCHES)).data,
  });

  const geoNodes = useQuery({
    queryKey: ['geo', 'hierarchy'],
    enabled,
    queryFn: async () => (await apiClient.get<GeoNode[]>(ENDPOINTS.GEO.HIERARCHY)).data,
  });

  const franchises = useQuery({
    queryKey: ['admin', 'franchises'],
    enabled,
    queryFn: async () => (await apiClient.get<FranchiseRow[]>(ENDPOINTS.ADMIN.FRANCHISES)).data,
  });

  return {
    branches: branches.data ?? [],
    geoNodes: geoNodes.data ?? [],
    franchises: franchises.data ?? [],
    isLoading: branches.isLoading || franchises.isLoading,
    error: branches.isError ? branches.error : franchises.isError ? franchises.error : null,
    refetch: () => Promise.all([branches.refetch(), geoNodes.refetch(), franchises.refetch()]),
  };
}

export async function postCreateBranch(form: BranchFormState) {
  const res = await apiClient.post<BranchRow>(ENDPOINTS.ADMIN.BRANCHES, {
    branchCode: form.branchCode.trim().toUpperCase(),
    name: form.branchName.trim(),
    ownershipType: form.ownershipType,
    countryId: form.countryId,
    stateId: form.stateId,
    cityId: form.cityId,
    address: form.address.trim(),
    timezone: form.timezone.trim(),
  });
  return res.data;
}

export async function postCreateGeoNode(form: GeoFormState) {
  if (form.geoType === 'country') {
    await apiClient.post(ENDPOINTS.ADMIN.GEO_COUNTRIES, {
      name: form.geoName.trim(),
      isoCode: form.geoIso.trim().toUpperCase(),
      defaultTimezone: form.geoTz.trim(),
    });
    return;
  }
  if (form.geoType === 'state') {
    await apiClient.post(ENDPOINTS.ADMIN.GEO_STATES, {
      name: form.geoName.trim(),
      parentId: form.geoParentId,
    });
    return;
  }
  await apiClient.post(ENDPOINTS.ADMIN.GEO_CITIES, {
    name: form.geoName.trim(),
    parentId: form.geoParentId,
    defaultTimezone: form.geoTz.trim(),
  });
}

export async function postCreateFranchise(form: FranchiseFormState) {
  await apiClient.post(ENDPOINTS.ADMIN.FRANCHISES, {
    branchId: form.branchId,
    legalEntityName: form.legalEntityName.trim(),
    platformShareBps: form.platformShareBps,
    franchiseShareBps: 10000 - form.platformShareBps,
    franchiseFeeMinor: form.franchiseFeeMinor,
  });
}
