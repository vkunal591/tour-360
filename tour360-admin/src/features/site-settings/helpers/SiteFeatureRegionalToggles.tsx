'use client';

import React from 'react';
import {
  CURRENCIES,
  SITE_FEATURES,
  SUPPORTED_LANGUAGES,
  type PublicSiteConfig,
  type SiteFeatureFlags,
} from '@tour360/shared-contracts';
import { applyFeatureToggle, toggleEnabledCode } from '../siteSettings.helper';

export function FeaturesChecklistSection({
  config,
  onChange,
}: {
  config: PublicSiteConfig;
  onChange: (next: PublicSiteConfig) => void;
}) {
  return (
    <section className="max-w-4xl space-y-3">
      <p className="max-w-3xl text-xs leading-relaxed text-text-secondary">
        Disabled modules disappear from public navigation and reject new actions through the API. Existing bookings and orders remain available for customer access, support, and fulfilment.
      </p>
      <div className="divide-y divide-border rounded-lg border border-border bg-surface px-4">
        {SITE_FEATURES.map((feature) => {
          const key = feature.key as keyof SiteFeatureFlags;
          const dependencyUnavailable =
            (key === 'productSales' && !config.features.marketplace) ||
            (['experience2d', 'live360', 'webxrVr', 'historicalExperiences'].includes(key) && !config.features.tourBookings);

          return (
            <label key={feature.key} className="flex cursor-pointer items-center justify-between gap-5 py-3.5">
              <span>
                <span className="block text-sm font-semibold text-text-primary">{feature.label}</span>
                <span className="mt-0.5 block max-w-2xl text-xs text-text-muted">{feature.description}</span>
                {dependencyUnavailable && (
                  <span className="mt-1 block text-[11px] font-medium text-warning">
                    Enable {key === 'productSales' ? 'Marketplace' : 'Tour bookings'} first.
                  </span>
                )}
              </span>
              <input
                type="checkbox"
                checked={config.features[key]}
                disabled={dependencyUnavailable}
                onChange={(e) => onChange({ ...config, features: applyFeatureToggle(config.features, key, e.target.checked) })}
                className="h-4 w-4 accent-primary"
              />
            </label>
          );
        })}
      </div>
    </section>
  );
}

export function RegionalOptionsChecklist({
  mode,
  config,
  onChange,
}: {
  mode: 'languages' | 'currencies';
  config: PublicSiteConfig;
  onChange: (next: PublicSiteConfig) => void;
}) {
  return (
    <section className="max-w-3xl space-y-3">
      <p className="text-xs leading-relaxed text-text-secondary">
        Enable only catalog entries with complete support. Adding a language requires translated content; adding a currency requires gateway and pricing/FX support before it can be made available here.
      </p>
      {mode === 'languages'
        ? SUPPORTED_LANGUAGES.map((language) => {
            const enabled = config.enabledLanguages.includes(language.code);
            return (
              <label key={language.code} className="flex cursor-pointer items-center justify-between gap-4 border-b border-border py-3">
                <span>
                  <span className="block text-sm font-semibold text-text-primary">{language.nativeLabel}</span>
                  <span className="text-xs text-text-muted">{language.label} · {language.code.toUpperCase()}</span>
                </span>
                <input
                  type="checkbox"
                  checked={enabled}
                  disabled={language.code === 'en' && enabled}
                  onChange={() => onChange({ ...config, enabledLanguages: toggleEnabledCode(config.enabledLanguages, language.code) })}
                  className="h-4 w-4 accent-primary"
                />
              </label>
            );
          })
        : Object.values(CURRENCIES).map((currency) => {
            const enabled = config.enabledCurrencies.includes(currency.code);
            return (
              <label key={currency.code} className="flex cursor-pointer items-center justify-between gap-4 border-b border-border py-3">
                <span>
                  <span className="block text-sm font-semibold text-text-primary">{currency.code} · {currency.symbol}</span>
                  <span className="text-xs text-text-muted">{currency.name} · Existing checkout support</span>
                </span>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={() => onChange({ ...config, enabledCurrencies: toggleEnabledCode(config.enabledCurrencies, currency.code) })}
                  className="h-4 w-4 accent-primary"
                />
              </label>
            );
          })}
    </section>
  );
}
