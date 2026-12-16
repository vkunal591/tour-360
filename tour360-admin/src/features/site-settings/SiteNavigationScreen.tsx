'use client';

import React, { useEffect, useState } from 'react';
import { DEFAULT_PUBLIC_SITE_CONFIG, type PublicSiteConfig } from '@tour360/shared-contracts';
import { HeroSectionManager } from '@/components/site/HeroSectionManager';
import { AppButton } from '@/components/ui/AppButton';
import { FeaturesChecklistSection, RegionalOptionsChecklist } from './helpers/SiteFeatureRegionalToggles';
import { SiteNavGroupsEditor } from './helpers/SiteNavGroupsEditor';
import { useSaveSiteConfigMutation, useSiteConfigQuery } from './siteSettings.api';
import { useAuthStore } from '@/store/useAuthStore';

type ConfigSection = 'hero' | 'features' | 'headerGroups' | 'footerGroups' | 'languages' | 'currencies';

const SECTIONS: { key: ConfigSection; label: string }[] = [
  { key: 'hero', label: 'Hero Section' },
  { key: 'features', label: 'Features' },
  { key: 'headerGroups', label: 'Header' },
  { key: 'footerGroups', label: 'Footer' },
  { key: 'languages', label: 'Languages' },
  { key: 'currencies', label: 'Currencies' },
];

export function SiteNavigationScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const [section, setSection] = useState<ConfigSection>('features');
  const [config, setConfig] = useState<PublicSiteConfig>(DEFAULT_PUBLIC_SITE_CONFIG);

  const { data, isLoading } = useSiteConfigQuery(accessToken);
  useEffect(() => {
    if (data) setConfig(data);
  }, [data]);

  const saveMutation = useSaveSiteConfigMutation(setConfig, 'Public site configuration saved.');

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Site Management</p>
          <h1 className="mt-1 text-xl font-extrabold text-text-primary">Website Features, Navigation &amp; Regional Options</h1>
          <p className="mt-1 max-w-2xl text-xs text-text-muted">Control public modules, menus, and the language and currency choices available to visitors.</p>
        </div>
        <AppButton
          icon="upload"
          loading={saveMutation.isPending}
          loadingLabel="Saving..."
          disabled={isLoading}
          onClick={() => saveMutation.mutate(config)}
        >
          Save site configuration
        </AppButton>
      </header>

      <nav aria-label="Configuration sections" className="flex flex-wrap gap-1 border-b border-border">
        {SECTIONS.map((item) => (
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
        <FeaturesChecklistSection config={config} onChange={setConfig} />
      ) : section === 'languages' || section === 'currencies' ? (
        <RegionalOptionsChecklist mode={section} config={config} onChange={setConfig} />
      ) : (
        <SiteNavGroupsEditor groupKey={section} config={config} onChange={setConfig} />
      )}
    </div>
  );
}
