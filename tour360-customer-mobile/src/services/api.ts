import {
  createApiClient,
  formatMoney,
  CurrencyCode,
} from '@tour360/shared-contracts';
import { useAuthStore } from '../store/useAuthStore';
import { usePreferencesStore } from '../store/usePreferencesStore';

export const apiClient = createApiClient({
  baseUrl: 'http://10.0.2.2:4000',
  getAccessToken: () => useAuthStore.getState().accessToken,
  getRefreshToken: () => useAuthStore.getState().refreshToken,
  onTokensRefreshed: (accessToken, refreshToken) =>
    useAuthStore.getState().setTokens(accessToken, refreshToken),
  onAuthExpired: () => useAuthStore.getState().clearSession(),
  getLanguage: () => usePreferencesStore.getState().language,
  getCurrency: () => usePreferencesStore.getState().currency,
  getTimezone: () => usePreferencesStore.getState().timezone,
});

export function formatMobilePrice(amountMinor: number, currencyOverride?: CurrencyCode) {
  const { currency, language } = usePreferencesStore.getState();
  const locale = language === 'hi' ? 'en-IN' : 'en-US';
  return formatMoney(amountMinor, currencyOverride ?? currency, locale);
}
