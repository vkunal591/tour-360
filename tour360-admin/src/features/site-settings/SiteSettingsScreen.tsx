'use client';

import React, { useEffect, useState } from 'react';
import {
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_PUBLIC_SITE_CONFIG,
  type PublicSiteConfig,
  type PublicSiteNavGroup,
  type PublicSiteNavLink,
} from '@tour360/shared-contracts';
import { HeroSectionManager } from '@/components/site/HeroSectionManager';
import { HomepageSectionsManager } from '@/components/site/HomepageSectionsManager';
import { NavigationGroupDialog } from '@/components/site/NavigationGroupDialog';
import { WhyTour360Manager } from '@/components/site/WhyTour360Manager';
import { AppButton } from '@/components/ui/AppButton';
import { AdminIconName, AppIcon } from '@/components/ui/AppIcon';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAuthStore } from '@/store/useAuthStore';
import { SiteSettingsNavTab } from './helpers/SiteSettingsNavTab';
import { SiteFeaturesTableTab, SiteRegionalTableTab, SiteSettingsOverviewTab } from './helpers/SiteSettingsOverviewTab';
import { useSaveSiteConfigMutation, useSiteConfigQuery } from './siteSettings.api';
import { createBlankGroup, createBlankLink, updateNavGroup, updateNavLink } from './siteSettings.helper';

type SettingsSection = 'overview' | 'sections' | 'hero' | 'why-tour360' | 'features' | 'header' | 'footer' | 'languages' | 'currencies';

const SECTIONS: Array<{ key: SettingsSection; label: string; icon: AdminIconName }> = [
  { key: 'overview', label: 'Overview', icon: 'globe' },
  { key: 'hero', label: 'Hero & banners', icon: 'calendar' },
  { key: 'sections', label: 'Homepage Sections', icon: 'layers' },
  { key: 'why-tour360', label: 'Why Tour360', icon: 'sparkles' },
  { key: 'features', label: 'Features', icon: 'sliders' },
  { key: 'header', label: 'Header navigation', icon: 'layers' },
  { key: 'footer', label: 'Footer navigation', icon: 'layers' },
  { key: 'languages', label: 'Languages', icon: 'languages' },
  { key: 'currencies', label: 'Currencies', icon: 'wallet' },
];

export function SiteSettingsScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const [section, setSection] = useState<SettingsSection>('overview');
  const [config, setConfig] = useState<PublicSiteConfig>(DEFAULT_PUBLIC_SITE_CONFIG);
  const [selectedGroupId, setSelectedGroupIdState] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'group' | 'link'; groupId: string; linkId?: string; label: string } | null>(null);
  const [groupEditorOpen, setGroupEditorOpen] = useState(false);
  const [groupEditorMode, setGroupEditorMode] = useState<'create' | 'edit'>('edit');

  const { data, isLoading } = useSiteConfigQuery(accessToken);
  useEffect(() => { if (data) setConfig(data); }, [data]);

  const saveMutation = useSaveSiteConfigMutation(setConfig, 'Site settings saved and audit recorded.');

  const updateConfig = (patch: Partial<PublicSiteConfig>) => setConfig((cur) => ({ ...cur, ...patch }));
  const activeGroupType = section === 'header' ? 'headerGroups' : 'footerGroups';
  const groups = config[activeGroupType];
  const selectedGroup = groups.find((g) => g.id === selectedGroupId) ?? groups[0];

  const selectGroupAndOpen = (id: string) => {
    setSelectedGroupIdState(id);
    setGroupEditorMode(groups.some((g) => g.id === id) ? 'edit' : 'create');
    setGroupEditorOpen(true);
  };

  useEffect(() => {
    if ((section === 'header' || section === 'footer') && !groups.some((g) => g.id === selectedGroupId)) {
      setSelectedGroupIdState(groups[0]?.id ?? '');
    }
  }, [section, groups, selectedGroupId]);

  const updateGroups = (nextGroups: PublicSiteNavGroup[]) => updateConfig({ [activeGroupType]: nextGroups } as Partial<PublicSiteConfig>);
  const updateGroup = (id: string, patch: Partial<PublicSiteNavGroup>) => updateGroups(updateNavGroup(groups, id, patch));
  const removeGroup = (id: string) => {
    const remaining = groups.filter((g) => g.id !== id);
    updateGroups(remaining);
    if (selectedGroupId === id) setSelectedGroupIdState(remaining[0]?.id ?? '');
  };
  const closeGroupEditor = () => {
    if (groupEditorMode === 'create' && selectedGroup?.label === 'New menu group') removeGroup(selectedGroup.id);
    setGroupEditorOpen(false);
  };
  const updateLink = (groupId: string, linkId: string, patch: Partial<PublicSiteNavLink>) => updateGroups(updateNavLink(groups, groupId, linkId, patch));
  const addLink = (groupId: string) => updateGroups(groups.map((g) => (g.id === groupId ? { ...g, links: [...g.links, createBlankLink(activeGroupType === 'headerGroups')] } : g)));
  const removeLink = (groupId: string, linkId: string) => updateGroups(groups.map((g) => (g.id === groupId ? { ...g, links: g.links.filter((l) => l.id !== linkId) } : g)));

  const enabledFeatureCount = Object.values(config.features).filter(Boolean).length;
  const enabledGroupCount = [...config.headerGroups, ...config.footerGroups].filter((g) => g.enabled).length;

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary">Control center</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl">Site Settings</h1>
          <p className="mt-1 max-w-2xl text-sm text-text-muted">Manage every customer-facing setting from one governed, auditable workspace.</p>
        </div>
        <AppButton icon="upload" iconSize={15} loading={saveMutation.isPending} loadingLabel="Publishing..." disabled={isLoading} onClick={() => saveMutation.mutate(config)}>
          Publish changes
        </AppButton>
      </header>

      <div className="space-y-5">
        <nav aria-label="Site settings sections" className="overflow-x-auto rounded-2xl border border-border/80 bg-surface p-2 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
          <div className="flex min-w-max gap-1">
            {SECTIONS.map((item) => (
              <button key={item.key} type="button" onClick={() => setSection(item.key)} aria-current={section === item.key ? 'page' : undefined} className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${section === item.key ? 'bg-primary text-white shadow-md shadow-primary/20' : 'text-text-secondary hover:bg-elevated hover:text-text-primary'}`}>
                <AppIcon name={item.icon} size={15} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </nav>

        <div className="rounded-2xl border border-info/20 bg-info-bg px-4 py-3 text-xs text-info">
          <span className="font-bold">Publishing model:</span> Changes stay local until you publish. Every publish is validated and audit logged.
        </div>

        <main className="site-settings-main min-w-0 space-y-5">
          {isLoading ? <div className="h-[520px] animate-pulse rounded-3xl bg-elevated" />
            : section === 'overview' ? <SiteSettingsOverviewTab config={config} enabledFeatureCount={enabledFeatureCount} enabledGroupCount={enabledGroupCount} />
            : section === 'sections' ? <HomepageSectionsManager sections={config.homepageSections ?? DEFAULT_HOMEPAGE_SECTIONS} onChange={(homepageSections) => updateConfig({ homepageSections })} />
            : section === 'hero' ? <HeroSectionManager config={config} onChange={setConfig} />
            : section === 'why-tour360' ? <WhyTour360Manager config={config} onChange={setConfig} />
            : section === 'features' ? <SiteFeaturesTableTab config={config} onChangeConfig={updateConfig} />
            : section === 'languages' || section === 'currencies' ? <SiteRegionalTableTab mode={section} config={config} onChangeConfig={updateConfig} />
            : (
              <SiteSettingsNavTab
                section={section} groups={groups} selectedGroup={selectedGroup}
                onAddGroup={() => { const g = createBlankGroup('New menu group'); updateGroups([...groups, g]); selectGroupAndOpen(g.id); }}
                onSelectGroup={selectGroupAndOpen} onUpdateGroup={updateGroup} onAddLink={addLink} onUpdateLink={updateLink}
                onRequestDeleteGroup={(g) => setDeleteTarget({ kind: 'group', groupId: g.id, label: g.label })}
                onRequestDeleteLink={(groupId, link) => setDeleteTarget({ kind: 'link', groupId, linkId: link.id, label: link.label })}
              />
            )}

          <ConfirmDialog
            open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}
            title={deleteTarget?.kind === 'group' ? 'Delete navigation group?' : 'Delete navigation link?'}
            description={`This will remove “${deleteTarget?.label ?? ''}” from the pending site configuration. Publish changes only when you are ready.`}
            confirmLabel="Delete" variant="danger"
            onConfirm={() => {
              if (deleteTarget?.kind === 'group') removeGroup(deleteTarget.groupId);
              if (deleteTarget?.kind === 'link' && deleteTarget.linkId) removeLink(deleteTarget.groupId, deleteTarget.linkId);
              setDeleteTarget(null);
            }}
          />

          <NavigationGroupDialog
            open={groupEditorOpen} mode={groupEditorMode} type={section === 'header' ? 'header' : 'footer'} group={selectedGroup}
            onClose={closeGroupEditor} onChangeGroup={(patch) => selectedGroup && updateGroup(selectedGroup.id, patch)}
            onAddLink={() => selectedGroup && addLink(selectedGroup.id)} onChangeLink={(linkId, patch) => selectedGroup && updateLink(selectedGroup.id, linkId, patch)}
            onDeleteGroup={() => selectedGroup && setDeleteTarget({ kind: 'group', groupId: selectedGroup.id, label: selectedGroup.label })}
            onDeleteLink={(link) => selectedGroup && setDeleteTarget({ kind: 'link', groupId: selectedGroup.id, linkId: link.id, label: link.label })}
          />
        </main>
      </div>
    </div>
  );
}
