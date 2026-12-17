'use client';

import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { AuthUser, ENDPOINTS, ResolvedAuthPermissions } from '@tour360/shared-contracts';
import { ToastViewport } from '@/components/ui/ToastViewport';
import { apiClient } from '@/lib/api';
import { getStoredAdminRefreshToken, useAuthStore } from '@/store/useAuthStore';

function SessionBootstrapper({
  queryClient,
  children,
}: {
  queryClient: QueryClient;
  children: React.ReactNode;
}) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const hydrated = useAuthStore((s) => s.hydrated);
  const setSession = useAuthStore((s) => s.setSession);
  const setHydrated = useAuthStore((s) => s.setHydrated);
  const clearSession = useAuthStore((s) => s.clearSession);

  useEffect(() => {
    if (hydrated || accessToken) {
      if (!hydrated) setHydrated(true);
      return;
    }

    let cancelled = false;
    const bootstrap = async () => {
      const storedRt = getStoredAdminRefreshToken();
      if (!storedRt) {
        if (!cancelled) setHydrated(true);
        return;
      }
      try {
        const res = await apiClient.post<{
          user: AuthUser;
          accessToken: string;
          refreshToken: string;
          resolvedPermissions: ResolvedAuthPermissions;
        }>(
          ENDPOINTS.AUTH.REFRESH_TOKEN,
          { portal: 'admin', refreshToken: storedRt },
          { skipAuth: true },
        );
        if (!cancelled && res.data?.accessToken) {
          setSession(res.data);
          return;
        }
      } catch {
        // expired refresh token -> purge dead session & query cache
        if (!cancelled) {
          clearSession();
          queryClient.clear();
        }
      }
      if (!cancelled) setHydrated(true);
    };

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [accessToken, hydrated, setHydrated, setSession, clearSession, queryClient]);

  return <>{children}</>;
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
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <SessionBootstrapper queryClient={queryClient}>{children}</SessionBootstrapper>
        <ToastViewport />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
