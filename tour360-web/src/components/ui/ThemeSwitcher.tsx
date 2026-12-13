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

  const current = (mounted ? theme : 'light') as ThemeMode;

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
      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 text-xs font-semibold text-text-secondary transition hover:border-primary/40 hover:text-primary"
    >
      <AppIcon
        name={current === 'dark' ? 'moon' : 'sun'}
        size={14}
        className={current === 'dark' ? 'text-sky-accent' : 'text-primary'}
      />
      <span className="hidden capitalize xl:inline">{current}</span>
    </button>
  );
}
