'use client';

import React, { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { THEME_MODES, ThemeMode } from '@tour360/shared-contracts';
import { AppIcon } from './AppIcon';
import { usePreferencesStore } from '@/store/usePreferencesStore';

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const setStoredTheme = usePreferencesStore((s) => s.setTheme);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const current = (mounted ? theme : 'system') as ThemeMode;

  const nextTheme = () => {
    const idx = THEME_MODES.indexOf(current);
    const next = THEME_MODES[(idx + 1) % THEME_MODES.length];
    setTheme(next);
    setStoredTheme(next);
  };

  return (
    <button
      type="button"
      onClick={nextTheme}
      title={`Theme: ${current}`}
      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text-secondary transition hover:bg-elevated"
    >
      <AppIcon name={current === 'dark' ? 'moon' : 'sun'} size={15} />
      <span className="capitalize">{current}</span>
    </button>
  );
}
