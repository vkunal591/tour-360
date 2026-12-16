'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS, type PublicSiteConfig } from '@tour360/shared-contracts';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';

export function useSiteConfigQuery(accessToken: string | null) {
  return useQuery({
    queryKey: ['admin', 'settings', 'site-config'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<PublicSiteConfig>(ENDPOINTS.ADMIN.SETTINGS_SITE_CONFIG)).data,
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
    },
  });
}
