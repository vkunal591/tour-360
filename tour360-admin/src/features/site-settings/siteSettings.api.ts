'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS, type PublicSiteConfig } from '@tour360/shared-contracts';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';

export interface SiteConfigHistoryEntry {
  id: string;
  actorStaffId?: string | null;
  actorRole: string;
  action: string;
  createdAtUtc: string;
  diff: { before?: unknown; after?: unknown } | null;
}

export function useSiteConfigQuery(accessToken: string | null) {
  return useQuery({
    queryKey: ['admin', 'settings', 'site-config'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<PublicSiteConfig>(ENDPOINTS.ADMIN.SETTINGS_SITE_CONFIG)).data,
  });
}

export function useSiteConfigHistoryQuery(accessToken: string | null, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'settings', 'site-config-history'],
    enabled: Boolean(accessToken) && enabled,
    queryFn: async () =>
      (
        await apiClient.get<SiteConfigHistoryEntry[]>(
          ENDPOINTS.ADMIN.SETTINGS_SITE_CONFIG_HISTORY,
        )
      ).data,
  });
}

export function useSaveSiteConfigMutation(
  onSaved: (saved: PublicSiteConfig) => void,
  successMessage = 'Public site configuration saved.',
) {
  const queryClient = useQueryClient();

  return useToastMutation({
    mutationFn: async (config: PublicSiteConfig) =>
      (await apiClient.put<PublicSiteConfig>(ENDPOINTS.ADMIN.SETTINGS_SITE_CONFIG, config)).data,
    successMessage,
    onSuccess: (saved) => {
      onSaved(saved);
      queryClient.invalidateQueries({ queryKey: ['public', 'site-config'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'settings', 'site-config-history'] });
    },
  });
}
