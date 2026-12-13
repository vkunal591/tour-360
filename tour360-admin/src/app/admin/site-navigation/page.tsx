'use client';

import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CURRENCIES,
  DEFAULT_PUBLIC_SITE_CONFIG,
  ENDPOINTS,
  ICON_NAMES,
  SITE_FEATURES,
  SUPPORTED_LANGUAGES,
  type PublicSiteConfig,
  type PublicSiteNavGroup,
  type PublicSiteNavLink,
  type SiteFeatureFlags,
} from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { HeroSectionManager } from '@/components/site/HeroSectionManager';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

type ConfigSection = 'hero' | 'features' | 'headerGroups' | 'footerGroups' | 'languages' | 'currencies';

const inputClass =
  'w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-text-primary outline-none focus:border-primary';
const buttonClass =
  'inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-semibold text-text-secondary transition hover:border-primary hover:text-primary disabled:opacity-50';

function makeId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export default function SiteNavigationPage() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();
  const [section, setSection] = useState<ConfigSection>('features');
  const [config, setConfig] = useState<PublicSiteConfig>(DEFAULT_PUBLIC_SITE_CONFIG);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'settings', 'site-config'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<PublicSiteConfig>(ENDPOINTS.ADMIN.SETTINGS_SITE_CONFIG)).data,
  });

  useEffect(() => {
    if (data) setConfig(data);
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const response = await apiClient.put<PublicSiteConfig>(
        ENDPOINTS.ADMIN.SETTINGS_SITE_CONFIG,
        config,
      );
      return response.data;
    },
    onSuccess: (saved) => {
      setConfig(saved);
      queryClient.invalidateQueries({ queryKey: ['public', 'site-config'] });
      pushToast({ variant: 'success', message: 'Public site configuration saved.' });
    },
    onError: (error) => pushToast({ variant: 'error', message: getErrorMessage(error) }),
  });

  const updateGroups = (key: 'headerGroups' | 'footerGroups', groups: PublicSiteNavGroup[]) =>
    setConfig((current) => ({ ...current, [key]: groups }));

  const updateGroup = (
    key: 'headerGroups' | 'footerGroups',
    groupId: string,
    patch: Partial<PublicSiteNavGroup>,
  ) => updateGroups(key, config[key].map((group) => group.id === groupId ? { ...group, ...patch } : group));

  const updateLink = (
    key: 'headerGroups' | 'footerGroups',
    groupId: string,
    linkId: string,
    patch: Partial<PublicSiteNavLink>,
  ) => updateGroups(key, config[key].map((group) => group.id === groupId
    ? { ...group, links: group.links.map((link) => link.id === linkId ? { ...link, ...patch } : link) }
    : group));

  const moveGroup = (key: 'headerGroups' | 'footerGroups', index: number, direction: -1 | 1) => {
    const groups = [...config[key]];
    const target = index + direction;
    if (target < 0 || target >= groups.length) return;
    [groups[index], groups[target]] = [groups[target], groups[index]];
    updateGroups(key, groups);
  };

  const moveLink = (key: 'headerGroups' | 'footerGroups', groupId: string, index: number, direction: -1 | 1) => {
    updateGroups(key, config[key].map((group) => {
      if (group.id !== groupId) return group;
      const links = [...group.links];
      const target = index + direction;
      if (target < 0 || target >= links.length) return group;
      [links[index], links[target]] = [links[target], links[index]];
      return { ...group, links };
    }));
  };

  const toggleCode = (key: 'enabledLanguages' | 'enabledCurrencies', code: string) => {
    setConfig((current) => {
      const values = current[key] as string[];
      if (values.includes(code)) {
        if (values.length === 1) return current;
        return { ...current, [key]: values.filter((value) => value !== code) };
      }
      return { ...current, [key]: [...values, code] };
    });
  };

  const toggleFeature = (key: keyof SiteFeatureFlags, enabled: boolean) => {
    setConfig((current) => {
      const features = { ...current.features, [key]: enabled };
      if (key === 'marketplace' && !enabled) features.productSales = false;
      if (key === 'tourBookings' && !enabled) {
        features.experience2d = false;
        features.live360 = false;
        features.webxrVr = false;
        features.historicalExperiences = false;
      }
      return { ...current, features };
    });
  };

  const sections: { key: ConfigSection; label: string }[] = [
    { key: 'hero', label: 'Hero Section' },
    { key: 'features', label: 'Features' },
    { key: 'headerGroups', label: 'Header' },
    { key: 'footerGroups', label: 'Footer' },
    { key: 'languages', label: 'Languages' },
    { key: 'currencies', label: 'Currencies' },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Site Management</p>
          <h1 className="mt-1 text-xl font-extrabold text-text-primary">Website Features, Navigation &amp; Regional Options</h1>
          <p className="mt-1 max-w-2xl text-xs text-text-muted">
          Control public modules, menus, and the language and currency choices available to visitors.
          </p>
        </div>
        <button
          type="button"
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending || isLoading}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-xs font-bold text-on-primary transition hover:bg-primary-hover disabled:opacity-50"
        >
          <AppIcon name="upload" size={14} />
          {saveMutation.isPending ? 'Saving...' : 'Save site configuration'}
        </button>
      </header>

      <nav aria-label="Configuration sections" className="flex flex-wrap gap-1 border-b border-border">
        {sections.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={section === item.key}
            onClick={() => setSection(item.key)}
            className={`border-b-2 px-4 py-3 text-xs font-bold transition ${section === item.key ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'}`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-lg bg-elevated" />
      ) : section === 'hero' ? (
        <HeroSectionManager config={config} onChange={setConfig} />
      ) : section === 'features' ? (
        <section className="max-w-4xl space-y-3">
          <p className="max-w-3xl text-xs leading-relaxed text-text-secondary">
            Disabled modules disappear from public navigation and reject new actions through the API. Existing bookings and orders remain available for customer access, support, and fulfilment.
          </p>
          <div className="divide-y divide-border rounded-lg border border-border bg-surface px-4">
            {SITE_FEATURES.map((feature) => {
              const key = feature.key as keyof SiteFeatureFlags;
              const enabled = config.features[key];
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
                    checked={enabled}
                    disabled={dependencyUnavailable}
                    onChange={(event) => toggleFeature(key, event.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                </label>
              );
            })}
          </div>
        </section>
      ) : section === 'languages' || section === 'currencies' ? (
        <section className="max-w-3xl space-y-3">
          <p className="text-xs leading-relaxed text-text-secondary">
            Enable only catalog entries with complete support. Adding a language requires translated content; adding a currency requires gateway and pricing/FX support before it can be made available here.
          </p>
          {section === 'languages' ? SUPPORTED_LANGUAGES.map((language) => {
            const enabled = config.enabledLanguages.includes(language.code);
            return (
              <label key={language.code} className="flex cursor-pointer items-center justify-between gap-4 border-b border-border py-3">
                <span>
                  <span className="block text-sm font-semibold text-text-primary">{language.nativeLabel}</span>
                  <span className="text-xs text-text-muted">{language.label} · {language.code.toUpperCase()}</span>
                </span>
                <input type="checkbox" checked={enabled} disabled={language.code === 'en' && enabled} onChange={() => toggleCode('enabledLanguages', language.code)} className="h-4 w-4 accent-primary" />
              </label>
            );
          }) : Object.values(CURRENCIES).map((currency) => {
            const enabled = config.enabledCurrencies.includes(currency.code);
            return (
              <label key={currency.code} className="flex cursor-pointer items-center justify-between gap-4 border-b border-border py-3">
                <span>
                  <span className="block text-sm font-semibold text-text-primary">{currency.code} · {currency.symbol}</span>
                  <span className="text-xs text-text-muted">{currency.name} · Existing checkout support</span>
                </span>
                <input type="checkbox" checked={enabled} onChange={() => toggleCode('enabledCurrencies', currency.code)} className="h-4 w-4 accent-primary" />
              </label>
            );
          })}
        </section>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-text-primary">{section === 'headerGroups' ? 'Header menu groups' : 'Footer link groups'}</h2>
              <p className="mt-1 text-xs text-text-muted">Links must use a local path, for example /destinations or /marketplace?category=textile.</p>
            </div>
            <button
              type="button"
              onClick={() => updateGroups(section, [...config[section], { id: makeId('group'), label: 'New group', href: '/', enabled: true, links: [] }])}
              className={buttonClass}
            >
              <AppIcon name="plus" size={14} /> Add group
            </button>
          </div>

          {config[section].map((group, groupIndex) => (
            <section key={group.id} className="border-y border-border py-4">
              <div className="grid gap-3 md:grid-cols-[minmax(120px,0.8fr)_minmax(160px,1fr)_auto] md:items-end">
                <label className="text-[11px] font-semibold text-text-secondary">Group label<input className={`${inputClass} mt-1`} value={group.label} onChange={(event) => updateGroup(section, group.id, { label: event.target.value })} /></label>
                <label className="text-[11px] font-semibold text-text-secondary">Group destination<input className={`${inputClass} mt-1`} value={group.href} onChange={(event) => updateGroup(section, group.id, { href: event.target.value })} /></label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-text-secondary"><input type="checkbox" checked={group.enabled} onChange={(event) => updateGroup(section, group.id, { enabled: event.target.checked })} className="h-4 w-4 accent-primary" />Visible</label>
                  <button type="button" title="Move group up" aria-label="Move group up" disabled={groupIndex === 0} onClick={() => moveGroup(section, groupIndex, -1)} className={buttonClass}><AppIcon name="chevronLeft" size={14} /></button>
                  <button type="button" title="Move group down" aria-label="Move group down" disabled={groupIndex === config[section].length - 1} onClick={() => moveGroup(section, groupIndex, 1)} className={buttonClass}><AppIcon name="chevronRight" size={14} /></button>
                  <button type="button" title="Delete group" aria-label="Delete group" onClick={() => updateGroups(section, config[section].filter((item) => item.id !== group.id))} className={buttonClass}><AppIcon name="trash" size={14} /></button>
                </div>
              </div>

              <div className="mt-4 space-y-3 border-l border-border pl-3 sm:pl-5">
                {group.links.map((link, linkIndex) => (
                  <div key={link.id} className="grid gap-2 border-b border-border/70 pb-3 last:border-0 md:grid-cols-2 xl:grid-cols-[1fr_1.2fr_1.3fr_130px_100px]">
                    <label className="text-[10px] font-semibold text-text-muted">Link label<input className={`${inputClass} mt-1`} value={link.label} onChange={(event) => updateLink(section, group.id, link.id, { label: event.target.value })} /></label>
                    <label className="text-[10px] font-semibold text-text-muted">Local path<input className={`${inputClass} mt-1`} value={link.href} onChange={(event) => updateLink(section, group.id, link.id, { href: event.target.value })} /></label>
                    {section === 'headerGroups' && <label className="text-[10px] font-semibold text-text-muted">Description<input className={`${inputClass} mt-1`} value={link.description ?? ''} onChange={(event) => updateLink(section, group.id, link.id, { description: event.target.value })} /></label>}
                    {section === 'headerGroups' && <label className="text-[10px] font-semibold text-text-muted">Icon<select className={`${inputClass} mt-1`} value={link.icon ?? 'globe'} onChange={(event) => updateLink(section, group.id, link.id, { icon: event.target.value as (typeof ICON_NAMES)[number] })}>{ICON_NAMES.map((icon) => <option key={icon} value={icon}>{icon}</option>)}</select></label>}
                    <div className="flex items-end gap-1.5">
                      <label className="inline-flex h-10 items-center gap-1.5 px-1 text-[10px] font-semibold text-text-muted"><input type="checkbox" checked={link.enabled} onChange={(event) => updateLink(section, group.id, link.id, { enabled: event.target.checked })} className="h-4 w-4 accent-primary" />On</label>
                      <button type="button" title="Move link up" aria-label="Move link up" disabled={linkIndex === 0} onClick={() => moveLink(section, group.id, linkIndex, -1)} className={buttonClass}><AppIcon name="chevronLeft" size={13} /></button>
                      <button type="button" title="Move link down" aria-label="Move link down" disabled={linkIndex === group.links.length - 1} onClick={() => moveLink(section, group.id, linkIndex, 1)} className={buttonClass}><AppIcon name="chevronRight" size={13} /></button>
                      <button type="button" title="Delete link" aria-label="Delete link" onClick={() => updateGroup(section, group.id, { links: group.links.filter((item) => item.id !== link.id) })} className={buttonClass}><AppIcon name="trash" size={13} /></button>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => updateGroup(section, group.id, { links: [...group.links, { id: makeId('link'), label: 'New link', href: '/', enabled: true, ...(section === 'headerGroups' ? { icon: 'globe' as const, description: '' } : {}) }] })}
                  className={buttonClass}
                >
                  <AppIcon name="plus" size={13} /> Add link
                </button>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
