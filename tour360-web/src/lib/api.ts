'use client';

import { createApiClient } from '@tour360/shared-contracts';
import { useAuthStore } from '@/store/useAuthStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';

export const apiClient = createApiClient({
  baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
  getAccessToken: () => useAuthStore.getState().accessToken,
  getRefreshToken: () => useAuthStore.getState().refreshToken,
  onTokensRefreshed: (accessToken, refreshToken) =>
    useAuthStore.getState().setTokens(accessToken, refreshToken),
  onAuthExpired: () => useAuthStore.getState().clearSession(),
  getLanguage: () => usePreferencesStore.getState().language,
  getCurrency: () => usePreferencesStore.getState().currency,
  getTimezone: () => usePreferencesStore.getState().timezone,
});
