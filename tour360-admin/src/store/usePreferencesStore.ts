'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  CurrencyCode,
  DEFAULT_CURRENCY,
  DEFAULT_LANGUAGE,
  LanguageCode,
  ThemeMode,
} from '@tour360/shared-contracts';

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
      timezone: 'UTC',
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      setCurrency: (currency) => set({ currency }),
    }),
    { name: 'tour360-admin-preferences' },
  ),
);
