'use client';

import React from 'react';
import { CURRENCIES, CurrencyCode } from '@tour360/shared-contracts';
import { usePreferencesStore } from '@/store/usePreferencesStore';

export function CurrencySwitcher() {
  const currency = usePreferencesStore((s) => s.currency);
  const setCurrency = usePreferencesStore((s) => s.setCurrency);

  return (
    <select
      aria-label="Currency"
      value={currency}
      onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
      className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text-secondary outline-none hover:bg-elevated"
    >
      {Object.values(CURRENCIES).map((c) => (
        <option key={c.code} value={c.code} className="bg-surface text-text-primary">
          {c.code} ({c.symbol})
        </option>
      ))}
    </select>
  );
}
