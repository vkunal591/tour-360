'use client';

import React from 'react';
import {
  CURRENCIES,
  SITE_FEATURES,
  SUPPORTED_LANGUAGES,
  type PublicSiteConfig,
  type SiteFeatureFlags,
} from '@tour360/shared-contracts';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { applyFeatureToggle } from '../siteSettings.helper';

export function SiteToggle({
  checked,
  onChange,
  disabled = false,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 rounded-full p-1 transition ${checked ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'} disabled:cursor-not-allowed disabled:opacity-50`}
    >
      <span className={`block h-4 w-4 rounded-full bg-white shadow-sm transition ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

export function SiteSettingsOverviewTab({
  config,
  enabledFeatureCount,
  enabledGroupCount,
}: {
  config: PublicSiteConfig;
  enabledFeatureCount: number;
  enabledGroupCount: number;
}) {
  return (
    <section className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiStatCard title="Site status" value="Live" deltaText="Public configuration active" icon="globe" variant="blue" />
        <KpiStatCard title="Enabled features" value={`${enabledFeatureCount}/${SITE_FEATURES.length}`} deltaText="Customer modules" icon="checkCircle" variant="green" />
        <KpiStatCard title="Navigation groups" value={String(enabledGroupCount)} deltaText="Header and footer" icon="layers" variant="purple" />
        <KpiStatCard title="Hero banners" value={String(config.hero.banners.length)} deltaText={`${config.hero.banners.filter((b) => b.enabled).length} published`} icon="calendar" variant="amber" />
      </div>

      <div className="rounded-3xl border border-border/80 bg-surface p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-primary">Quick health check</p>
            <h2 className="mt-2 text-xl font-extrabold tracking-tight text-text-primary">Your public site configuration is ready</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-text-muted">Use the sections on the left to control what visitors see and which new customer actions are available.</p>
          </div>
          <StatusBadge status="active" />
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl bg-elevated/60 p-4"><p className="text-xs font-bold text-text-primary">Feature dependencies</p><p className="mt-1 text-xs leading-relaxed text-text-muted">Marketplace and tour experience dependencies are validated before publishing.</p></div>
          <div className="rounded-2xl bg-elevated/60 p-4"><p className="text-xs font-bold text-text-primary">Safe public output</p><p className="mt-1 text-xs leading-relaxed text-text-muted">The public API receives only enabled, customer-safe configuration.</p></div>
          <div className="rounded-2xl bg-elevated/60 p-4"><p className="text-xs font-bold text-text-primary">Audit trail</p><p className="mt-1 text-xs leading-relaxed text-text-muted">Every published change is stored with before and after values.</p></div>
        </div>
      </div>
    </section>
  );
}

export function SiteFeaturesTableTab({
  config,
  onChangeConfig,
}: {
  config: PublicSiteConfig;
  onChangeConfig: (patch: Partial<PublicSiteConfig>) => void;
}) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-text-primary">Public features</h2>
        <p className="mt-1 text-sm text-text-muted">Toggle modules without removing existing bookings, orders, or support history.</p>
      </div>
      <div className="overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-elevated/50 text-[10px] font-extrabold uppercase tracking-wider text-text-muted">
            <tr><th className="px-5 py-4">Feature</th><th className="px-5 py-4">Description</th><th className="px-5 py-4">Dependency</th><th className="px-5 py-4 text-right">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {SITE_FEATURES.map((feature) => {
              const key = feature.key as keyof SiteFeatureFlags;
              const dependency = key === 'productSales' ? 'Marketplace' : ['experience2d', 'live360', 'webxrVr', 'historicalExperiences'].includes(key) ? 'Tour bookings' : 'None';
              const locked = (key === 'productSales' && !config.features.marketplace) || (dependency === 'Tour bookings' && !config.features.tourBookings);
              return (
                <tr key={feature.key} className="transition hover:bg-primary/[0.025]">
                  <td className="px-5 py-4"><p className="font-bold text-text-primary">{feature.label}</p><p className="mt-1 text-[11px] text-text-muted">{key}</p></td>
                  <td className="max-w-md px-5 py-4 text-xs leading-relaxed text-text-secondary">{feature.description}</td>
                  <td className="px-5 py-4 text-xs text-text-muted">{dependency}{locked && <span className="mt-1 block font-semibold text-warning">Enable dependency first</span>}</td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <StatusBadge status={config.features[key] ? 'active' : 'suspended'} />
                      <SiteToggle checked={config.features[key]} disabled={locked} label={`Toggle ${feature.label}`} onChange={(v) => onChangeConfig({ features: applyFeatureToggle(config.features, key, v) })} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function SiteRegionalTableTab({
  mode,
  config,
  onChangeConfig,
}: {
  mode: 'languages' | 'currencies';
  config: PublicSiteConfig;
  onChangeConfig: (patch: Partial<PublicSiteConfig>) => void;
}) {
  const rows = mode === 'languages' ? SUPPORTED_LANGUAGES : Object.values(CURRENCIES);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-text-primary">{mode === 'languages' ? 'Languages' : 'Currencies'}</h2>
        <p className="mt-1 text-sm text-text-muted">Only activate entries with complete translation, payment, pricing, and FX support.</p>
      </div>
      <div className="overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-elevated/50 text-[10px] font-extrabold uppercase tracking-wider text-text-muted">
            <tr><th className="px-5 py-4">{mode === 'languages' ? 'Language' : 'Currency'}</th><th className="px-5 py-4">Code</th><th className="px-5 py-4">Readiness</th><th className="px-5 py-4 text-right">Public status</th></tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {rows.map((item) => {
              const code = item.code;
              const enabled = mode === 'languages' ? config.enabledLanguages.includes(code as never) : config.enabledCurrencies.includes(code as never);
              return (
                <tr key={code} className="transition hover:bg-primary/[0.025]">
                  <td className="px-5 py-4 font-bold text-text-primary">{'nativeLabel' in item ? item.nativeLabel : `${item.symbol} ${item.name}`}</td>
                  <td className="px-5 py-4 font-mono text-xs text-text-secondary">{code.toUpperCase()}</td>
                  <td className="px-5 py-4 text-xs text-text-muted">{'nativeLabel' in item ? 'Translation catalog available' : `${item.defaultGateway} gateway · ${item.minorUnitDigits} decimals`}</td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <StatusBadge status={enabled ? 'active' : 'suspended'} />
                      <SiteToggle
                        checked={enabled}
                        disabled={
                          (mode === 'languages' && code === 'en' && enabled) ||
                          (enabled && (mode === 'languages' ? config.enabledLanguages.length <= 1 : config.enabledCurrencies.length <= 1))
                        }
                        label={`Toggle ${code}`}
                        onChange={(value) => {
                          const key = mode === 'languages' ? 'enabledLanguages' : 'enabledCurrencies';
                          const values = config[key] as string[];
                          onChangeConfig({ [key]: value ? [...values, code] : values.filter((v) => v !== code) } as Partial<PublicSiteConfig>);
                        }}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
