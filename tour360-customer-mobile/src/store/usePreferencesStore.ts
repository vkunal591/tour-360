import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  CurrencyCode,
  DEFAULT_CURRENCY,
  DEFAULT_LANGUAGE,
  LanguageCode,
  ThemeMode,
} from '@tour360/shared-contracts';
import i18n from '../i18n';

interface PreferencesState {
  theme: ThemeMode;
  language: LanguageCode;
  currency: CurrencyCode;
  timezone: string;
  setTheme: (theme: ThemeMode) => void;
  setLanguage: (language: LanguageCode) => void;
  setCurrency: (currency: CurrencyCode) => void;
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'system',
      language: DEFAULT_LANGUAGE,
      currency: DEFAULT_CURRENCY,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => {
        i18n.changeLanguage(language).catch(() => {});
        set({ language });
      },
      setCurrency: (currency) => set({ currency }),
    }),
    {
      name: 'tour360-mobile-preferences',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.language) {
          i18n.changeLanguage(state.language).catch(() => {});
        }
      },
    },
  ),
);
