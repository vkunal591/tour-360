'use client';

import { createApiClient } from '@tour360/shared-contracts';
import { useAuthStore } from '@/store/useAuthStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { useToastStore } from '@/store/useToastStore';

export const apiClient = createApiClient({
  baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
  getAccessToken: () => useAuthStore.getState().accessToken,
  getRefreshToken: () => useAuthStore.getState().refreshToken,
  onTokensRefreshed: (accessToken, refreshToken) =>
    useAuthStore.getState().setTokens(accessToken, refreshToken),
  onAuthExpired: () => {
    const hadSession = Boolean(useAuthStore.getState().accessToken);
    useAuthStore.getState().clearSession();
    if (hadSession) {
      useToastStore.getState().pushToast({
        variant: 'warning',
        title: 'Session Expired',
        message: 'Your session expired. Please sign in again.',
      });
    }
  },
  getLanguage: () => usePreferencesStore.getState().language,
  getCurrency: () => usePreferencesStore.getState().currency,
  getTimezone: () => usePreferencesStore.getState().timezone,
});
