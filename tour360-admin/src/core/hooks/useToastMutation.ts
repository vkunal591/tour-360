'use client';

import { QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAppTranslation } from '@/lib/i18n';
import { useToastStore } from '@/store/useToastStore';

interface UseToastMutationOptions<TData, TVariables> {
  mutationFn: (variables: TVariables) => Promise<TData>;
  invalidateKeys?: QueryKey[];
  successMessage?: string | ((data: TData, variables: TVariables) => string);
  onSuccess?: (data: TData, variables: TVariables) => void;
  onError?: (error: unknown, variables: TVariables) => void;
}

export function useToastMutation<TData = unknown, TVariables = void>({
  mutationFn,
  invalidateKeys,
  successMessage,
  onSuccess,
  onError,
}: UseToastMutationOptions<TData, TVariables>) {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);
  const { getErrorMessage } = useAppTranslation();

  return useMutation({
    mutationFn,
    onSuccess: async (data, variables) => {
      if (invalidateKeys && invalidateKeys.length > 0) {
        await Promise.all(
          invalidateKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
        );
      }
      if (successMessage) {
        const message =
          typeof successMessage === 'function'
            ? successMessage(data, variables)
            : successMessage;
        pushToast({ variant: 'success', message });
      }
      onSuccess?.(data, variables);
    },
    onError: (error, variables) => {
      pushToast({ variant: 'error', message: getErrorMessage(error) });
      onError?.(error, variables);
    },
  });
}
