'use client';

import React from 'react';
import { LanguageCode, SUPPORTED_LANGUAGES } from '@tour360/shared-contracts';
import { AppIcon } from './AppIcon';
import { usePreferencesStore } from '@/store/usePreferencesStore';

export function LanguageSwitcher() {
  const language = usePreferencesStore((s) => s.language);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);

  return (
    <label className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text-secondary">
      <AppIcon name="languages" size={15} />
      <select
        aria-label="Language"
        value={language}
        onChange={(e) => setLanguage(e.target.value as LanguageCode)}
        className="bg-transparent font-medium outline-none"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code} className="bg-surface text-text-primary">
            {lang.nativeLabel}
          </option>
        ))}
      </select>
    </label>
  );
}
