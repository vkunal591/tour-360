'use client';

import { QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAppTranslation } from '@/lib/i18n';
import { useToastStore } from '@/store/useToastStore';

interface UseToastMutationOptions<TData, TVariables> {
  mutationFn: (variables: TVariables) => Promise<TData>;
  invalidateKeys?: QueryKey[];
  successMessage?: string | ((data: TData, variables: TVariables) => string);
  onSuccess?: (data: TData, variables: TVariables) => void;
  onError?: (err: unknown) => void;
}

export function useToastMutation<TData = unknown, TVariables = void>({
  mutationFn,
  invalidateKeys,
  successMessage,
  onSuccess,
  onError,
}: UseToastMutationOptions<TData, TVariables>) {
  const queryClient = useQueryClient();
  const { getErrorMessage } = useAppTranslation();
  const pushToast = useToastStore((s) => s.pushToast);

  return useMutation({
    mutationFn,
    onSuccess: (data, variables) => {
      if (invalidateKeys) {
        for (const key of invalidateKeys) {
          queryClient.invalidateQueries({ queryKey: key });
        }
      }
      if (successMessage) {
        const message = typeof successMessage === 'function' ? successMessage(data, variables) : successMessage;
        pushToast({ variant: 'success', message });
      }
      onSuccess?.(data, variables);
    },
    onError: (err) => {
      pushToast({ variant: 'error', message: getErrorMessage(err) });
      onError?.(err);
    },
  });
}
