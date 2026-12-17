'use client';

import { useCallback } from 'react';
import {
  ErrorCode,
  NormalizedApiError,
  SHARED_MESSAGES,
  formatMoney,
} from '@tour360/shared-contracts';
import { usePreferencesStore } from '@/store/usePreferencesStore';

function getNested(obj: Record<string, unknown>, dotKey: string): string {
  const parts = dotKey.split('.');
  let current: unknown = obj;
  for (const p of parts) {
    if (current && typeof current === 'object' && p in current) {
      current = (current as Record<string, unknown>)[p];
    } else {
      return dotKey;
    }
  }
  return typeof current === 'string' ? current : dotKey;
}

export function useAppTranslation() {
  const language = usePreferencesStore((s) => s.language);
  const currency = usePreferencesStore((s) => s.currency);

  const t = useCallback(
    (key: string): string => {
      const dict = SHARED_MESSAGES[language] ?? SHARED_MESSAGES.en;
      const val = getNested(dict as unknown as Record<string, unknown>, key);
      if (val === key && language !== 'en') {
        return getNested(SHARED_MESSAGES.en as unknown as Record<string, unknown>, key);
      }
      return val;
    },
    [language],
  );

  const formatPrice = useCallback(
    (amountMinor: number, overrideCurrency?: typeof currency) => {
      const locale = language === 'hi' ? 'en-IN' : 'en-US';
      return formatMoney(amountMinor, overrideCurrency ?? currency, locale);
    },
    [language, currency],
  );

  const getErrorMessage = useCallback(
    (err: unknown): string => {
      if (err instanceof NormalizedApiError) {
        const mapped = t(`errors.${err.code satisfies ErrorCode}`);
        const msg = err.message?.trim();
        const isGeneric = !msg || msg === err.code || ['Bad Request', 'Conflict', 'Not Found', 'Forbidden', 'Unauthorized'].includes(msg);
        if (!isGeneric && err.code !== 'SERVER_ERROR') return msg;
        return mapped;
      }
      if (err instanceof Error) return err.message;
      return t('errors.SERVER_ERROR');
    },
    [t],
  );

  return { t, language, currency, formatPrice, getErrorMessage };
}
