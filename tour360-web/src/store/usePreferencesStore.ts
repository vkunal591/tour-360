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

export type GraphicsQuality = 'ultra' | 'eco';

interface PreferencesState {
  theme: ThemeMode;
  language: LanguageCode;
  currency: CurrencyCode;
  timezone: string;
  graphicsQuality: GraphicsQuality;
  ambientAudioEnabled: boolean;
  setTheme: (theme: ThemeMode) => void;
  setLanguage: (language: LanguageCode) => void;
  setCurrency: (currency: CurrencyCode) => void;
  setTimezone: (timezone: string) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  toggleAmbientAudio: () => void;
  setAmbientAudioEnabled: (enabled: boolean) => void;
}

const detectTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'light',
      language: DEFAULT_LANGUAGE,
      currency: DEFAULT_CURRENCY,
      timezone: detectTimezone(),
      graphicsQuality: 'ultra',
      ambientAudioEnabled: false,
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      setCurrency: (currency) => set({ currency }),
      setTimezone: (timezone) => set({ timezone }),
      setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),
      toggleAmbientAudio: () =>
        set((state) => ({ ambientAudioEnabled: !state.ambientAudioEnabled })),
      setAmbientAudioEnabled: (ambientAudioEnabled) => set({ ambientAudioEnabled }),
    }),
    { name: 'tour360-preferences' },
  ),
);
