import React, { createContext, useContext, useMemo } from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import {
  DARK_THEME_TOKENS,
  LIGHT_THEME_TOKENS,
  ThemeMode,
  ThemePalette,
} from '@tour360/shared-contracts';
import { usePreferencesStore } from '../store/usePreferencesStore';

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemePalette;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'system',
  isDark: false,
  colors: LIGHT_THEME_TOKENS,
  setMode: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const mode = usePreferencesStore((s) => s.theme);
  const setMode = usePreferencesStore((s) => s.setTheme);

  const isDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
  const colors = isDark ? DARK_THEME_TOKENS : LIGHT_THEME_TOKENS;

  const value = useMemo(
    () => ({ mode, isDark, colors, setMode }),
    [mode, isDark, colors, setMode],
  );

  return (
    <ThemeContext.Provider value={value}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.bgSurface}
      />
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
