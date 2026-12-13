'use client';

import React, { useEffect, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { AuthUser, ENDPOINTS, ResolvedAuthPermissions } from '@tour360/shared-contracts';
import { ToastViewport } from '@/components/ui/ToastViewport';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

function SessionBootstrap() {
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const storedRefresh =
      typeof window !== 'undefined'
        ? window.localStorage.getItem('tour360_web_refresh_token')
        : null;
    const { accessToken, setSession, clearSession, setHydrated } = useAuthStore.getState();

    if (accessToken || !storedRefresh) {
      setHydrated(true);
      return;
    }

    (async () => {
      try {
        const res = await apiClient.post<{
          user: AuthUser;
          accessToken: string;
          refreshToken: string;
          resolvedPermissions?: ResolvedAuthPermissions;
        }>(
          ENDPOINTS.AUTH.REFRESH_TOKEN,
          { refreshToken: storedRefresh },
          { skipAuth: true },
        );
        setSession(res.data);
      } catch {
        clearSession();
      }
    })();
  }, []);

  return null;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <SessionBootstrap />
        {children}
        <ToastViewport />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
