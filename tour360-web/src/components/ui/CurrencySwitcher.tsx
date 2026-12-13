'use client';

import React, { useEffect } from 'react';
import { CURRENCIES, CurrencyCode } from '@tour360/shared-contracts';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { usePreferencesStore } from '@/store/usePreferencesStore';

export function CurrencySwitcher() {
  const currency = usePreferencesStore((s) => s.currency);
  const setCurrency = usePreferencesStore((s) => s.setCurrency);
  const { data: config } = usePublicSiteConfig();
  const currencies = Object.values(CURRENCIES).filter((option) =>
    config?.enabledCurrencies.includes(option.code),
  );

  useEffect(() => {
    if (config && !config.enabledCurrencies.includes(currency)) {
      setCurrency(config.enabledCurrencies[0] as CurrencyCode);
    }
  }, [config?.enabledCurrencies, currency, setCurrency]);

  if (!config) return null;

  return (
    <select
      aria-label="Currency"
      value={currency}
      onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
      className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text-secondary outline-none hover:bg-elevated"
    >
      {currencies.map((c) => (
        <option key={c.code} value={c.code} className="bg-surface text-text-primary">
          {c.code} ({c.symbol})
        </option>
      ))}
    </select>
  );
}
