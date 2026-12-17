'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import { uploadMediaFile } from '@/lib/mediaUpload';
import type {
  ChangeRequestRow,
  DestRow,
  GeoNode,
  PackageRow,
  SessionRow,
} from './destinations.model';

export function useDestinationsCatalogQueries(accessToken: string | null) {
  const enabled = Boolean(accessToken);

  const destinations = useQuery({
    queryKey: ['admin', 'destinations'],
    enabled,
    queryFn: async () => (await apiClient.get<DestRow[]>(ENDPOINTS.ADMIN.DESTINATIONS)).data,
  });

  const packages = useQuery({
    queryKey: ['admin', 'packages'],
    enabled,
    queryFn: async () => (await apiClient.get<PackageRow[]>(ENDPOINTS.ADMIN.PACKAGES)).data,
  });

  const sessions = useQuery({
    queryKey: ['admin', 'sessions'],
    enabled,
    queryFn: async () => (await apiClient.get<SessionRow[]>(ENDPOINTS.ADMIN.SESSIONS)).data,
  });

  const changeRequests = useQuery({
    queryKey: ['admin', 'destination-requests'],
    enabled,
    queryFn: async () =>
      (await apiClient.get<ChangeRequestRow[]>(ENDPOINTS.ADMIN.DESTINATION_REQUESTS)).data,
  });

  const geoNodes = useQuery({
    queryKey: ['geo', 'hierarchy'],
    enabled,
    queryFn: async () => (await apiClient.get<GeoNode[]>(ENDPOINTS.GEO.HIERARCHY)).data,
  });

  const branches = useQuery({
    queryKey: ['admin', 'branches'],
    enabled,
    queryFn: async () =>
      (
        await apiClient.get<Array<{ id: string; name: string; branchCode: string }>>(
          ENDPOINTS.ADMIN.BRANCHES,
        )
      ).data,
  });

  const guides = useQuery({
    queryKey: ['admin', 'guides'],
    enabled,
    queryFn: async () =>
      (
        await apiClient.get<Array<{ id: string; fullName: string; verificationStatus: string }>>(
          ENDPOINTS.ADMIN.GUIDES,
        )
      ).data,
  });

  return {
    destinations: destinations.data ?? [],
    packages: packages.data ?? [],
    sessions: sessions.data ?? [],
    changeRequests: changeRequests.data ?? [],
    geoNodes: geoNodes.data ?? [],
    branches: branches.data ?? [],
    guides: guides.data ?? [],
    isLoading: destinations.isLoading || packages.isLoading || sessions.isLoading,
    error: destinations.isError ? destinations.error : packages.isError ? packages.error : sessions.isError ? sessions.error : changeRequests.isError ? changeRequests.error : null,
    refetch: () => Promise.all([destinations.refetch(), packages.refetch(), sessions.refetch(), changeRequests.refetch()]),
  };
}

export async function uploadDestinationOwnerFiles(
  queryClient: ReturnType<typeof useQueryClient>,
  ownerType: 'destination' | 'tour_package',
  ownerId: string,
  files: File[],
  onProgress: (state: { current: number; total: number } | null) => void,
) {
  onProgress({ current: 0, total: files.length });
  try {
    for (const [index, file] of files.entries()) {
      const isVideo = file.type.startsWith('video/') || /\.mp4$/i.test(file.name);
      await uploadMediaFile({
        file,
        ownerType,
        ownerId,
        assetType: isVideo ? 'video_360' : 'image',
        stereoLayout: 'mono',
      });
      onProgress({ current: index + 1, total: files.length });
    }
    queryClient.invalidateQueries({ queryKey: ['admin', 'media'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'destinations'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'packages'] });
  } finally {
    onProgress(null);
  }
}
