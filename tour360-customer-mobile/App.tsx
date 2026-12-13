import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import './src/i18n';
import { ThemeProvider } from './src/theme/ThemeProvider';
import { ToastBanner } from './src/components/ui/ToastBanner';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1 },
        },
      }),
  );

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <RootNavigator />
          <ToastBanner />
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
