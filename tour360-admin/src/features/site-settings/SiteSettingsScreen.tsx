'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_PUBLIC_SITE_CONFIG,
  publicSiteConfigSchema,
  type PublicSiteConfig,
  type PublicSiteNavGroup,
  type PublicSiteNavLink,
} from '@tour360/shared-contracts';
import { BespokeFormBuilder } from '@/components/site/BespokeFormBuilder';
import { HeroSectionManager } from '@/components/site/HeroSectionManager';
import { HomepageSectionsManager } from '@/components/site/HomepageSectionsManager';
import { NavigationGroupDialog } from '@/components/site/NavigationGroupDialog';
import { WhyTour360Manager } from '@/components/site/WhyTour360Manager';
import { AppButton } from '@/components/ui/AppButton';
import { AdminIconName, AppIcon } from '@/components/ui/AppIcon';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { SiteConfigHistoryDialog } from './helpers/SiteConfigHistoryDialog';
import { SiteSettingsNavTab } from './helpers/SiteSettingsNavTab';
import { SiteFeaturesTableTab, SiteRegionalTableTab, SiteSettingsOverviewTab } from './helpers/SiteSettingsOverviewTab';
import { useSaveSiteConfigMutation, useSiteConfigQuery } from './siteSettings.api';
import { createBlankGroup, createBlankLink, moveArrayItem, updateNavGroup, updateNavLink } from './siteSettings.helper';

export type SettingsSection = 'overview' | 'sections' | 'bespoke-form' | 'hero' | 'why-tour360' | 'features' | 'header' | 'footer' | 'languages' | 'currencies';

const SECTIONS: Array<{ key: SettingsSection; label: string; icon: AdminIconName }> = [
  { key: 'overview', label: 'Overview', icon: 'globe' },
  { key: 'hero', label: 'Hero & banners', icon: 'calendar' },
  { key: 'sections', label: 'Homepage Sections', icon: 'layers' },
  { key: 'bespoke-form', label: 'Bespoke Form', icon: 'mapPin' },
  { key: 'why-tour360', label: 'Why Tour360', icon: 'sparkles' },
  { key: 'features', label: 'Features', icon: 'sliders' },
  { key: 'header', label: 'Header navigation', icon: 'layers' },
  { key: 'footer', label: 'Footer navigation', icon: 'layers' },
  { key: 'languages', label: 'Languages', icon: 'languages' },
  { key: 'currencies', label: 'Currencies', icon: 'wallet' },
];

export function SiteSettingsScreen({ initialSection = 'overview' }: { initialSection?: SettingsSection }) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { getErrorMessage } = useAppTranslation();
  const [section, setSection] = useState<SettingsSection>(initialSection);
  const [config, setConfig] = useState<PublicSiteConfig>(DEFAULT_PUBLIC_SITE_CONFIG);
  const [selectedGroupId, setSelectedGroupIdState] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'group' | 'link'; groupId: string; linkId?: string; label: string } | null>(null);
  const [dialogDraft, setDialogDraft] = useState<{ mode: 'create' | 'edit'; group: PublicSiteNavGroup } | null>(null);

  const { data, isLoading, isError, error, refetch } = useSiteConfigQuery(accessToken);
  useEffect(() => { if (data) setConfig(data); }, [data]);

  const isDirty = useMemo(() => Boolean(data) && JSON.stringify(config) !== JSON.stringify(data), [config, data]);
  const validationIssues = useMemo(() => {
    const parsed = publicSiteConfigSchema.safeParse(config);
    return parsed.success ? [] : parsed.error.issues.slice(0, 4).map((i) => `${i.path.join('.') || 'config'}: ${i.message}`);
  }, [config]);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const saveMutation = useSaveSiteConfigMutation(setConfig, 'Site settings saved and audit recorded.');
  const updateConfig = (patch: Partial<PublicSiteConfig>) => setConfig((cur) => ({ ...cur, ...patch }));
  const activeGroupType = section === 'header' ? 'headerGroups' : 'footerGroups';
  const groups = config[activeGroupType];
  const selectedGroup = groups.find((g) => g.id === selectedGroupId) ?? groups[0];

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
  const saveGroupDialog = (saved: PublicSiteNavGroup) => {
    if (!dialogDraft) return;
    updateGroups(dialogDraft.mode === 'create' ? [...groups, saved] : groups.map((g) => (g.id === saved.id ? saved : g)));
    setSelectedGroupIdState(saved.id);
    setDialogDraft(null);
  };
  const addLink = (groupId: string) => updateGroups(groups.map((g) => (g.id === groupId ? { ...g, links: [...g.links, createBlankLink(activeGroupType === 'headerGroups')] } : g)));
  const updateLink = (groupId: string, linkId: string, patch: Partial<PublicSiteNavLink>) => updateGroups(updateNavLink(groups, groupId, linkId, patch));
  const moveLink = (groupId: string, idx: number, dir: -1 | 1) => updateGroups(groups.map((g) => (g.id === groupId ? { ...g, links: moveArrayItem(g.links, idx, dir) } : g)));
  const removeLink = (groupId: string, linkId: string) => updateGroups(groups.map((g) => (g.id === groupId ? { ...g, links: g.links.filter((l) => l.id !== linkId) } : g)));

  const enabledFeatureCount = Object.values(config.features).filter(Boolean).length;
  const enabledGroupCount = [...config.headerGroups, ...config.footerGroups].filter((g) => g.enabled).length;

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary">Control center</p>
            {isDirty && <span className="rounded-full bg-warning-bg px-2.5 py-0.5 text-[10px] font-bold text-warning">Unsaved draft</span>}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl">Site Settings</h1>
          <p className="mt-1 max-w-2xl text-sm text-text-muted">Manage every customer-facing setting from one governed, auditable workspace.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AppButton variant="secondary" icon="clock" disabled={isLoading} onClick={() => setHistoryOpen(true)}>History</AppButton>
          {isDirty && data && (
            <AppButton variant="secondary" icon="rotateCcw" disabled={saveMutation.isPending} onClick={() => setConfig(data)}>Discard changes</AppButton>
          )}
          <AppButton icon="upload" iconSize={15} loading={saveMutation.isPending} loadingLabel="Publishing..." disabled={isLoading || isError || validationIssues.length > 0} onClick={() => saveMutation.mutate(config)}>
            Publish changes
          </AppButton>
        </div>
      </header>

      {isError && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-danger/30 bg-danger-bg px-4 py-3 text-xs text-danger">
          <span>Unable to load live site settings ({getErrorMessage(error)}). Publishing is disabled until loaded.</span>
          <button type="button" onClick={() => void refetch()} className="font-bold underline">Retry</button>
        </div>
      )}

      {validationIssues.length > 0 && (
        <div className="rounded-2xl border border-danger/30 bg-danger-bg px-4 py-3 text-xs text-danger">
          <p className="font-bold">Resolve configuration validation errors before publishing:</p>
          <ul className="mt-1 list-disc pl-5">{validationIssues.map((issue) => <li key={issue} className="font-mono text-[11px]">{issue}</li>)}</ul>
        </div>
      )}

      <div className="space-y-5">
        <nav aria-label="Site settings sections" className="overflow-x-auto rounded-2xl border border-border/80 bg-surface p-2 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
          <div className="flex min-w-max gap-1">
            {SECTIONS.map((item) => (
              <button key={item.key} type="button" onClick={() => setSection(item.key)} aria-current={section === item.key ? 'page' : undefined} className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${section === item.key ? 'bg-primary text-white shadow-md shadow-primary/20' : 'text-text-secondary hover:bg-elevated hover:text-text-primary'}`}>
                <AppIcon name={item.icon} size={15} /><span>{item.label}</span>
              </button>
            ))}
          </div>
        </nav>

        <main className="site-settings-main min-w-0 space-y-5">
          {isLoading ? <div className="h-[520px] animate-pulse rounded-3xl bg-elevated" />
            : section === 'overview' ? <SiteSettingsOverviewTab config={config} enabledFeatureCount={enabledFeatureCount} enabledGroupCount={enabledGroupCount} />
            : section === 'sections' ? <HomepageSectionsManager sections={config.homepageSections ?? DEFAULT_HOMEPAGE_SECTIONS} onChange={(homepageSections) => updateConfig({ homepageSections })} />
            : section === 'bespoke-form' ? <BespokeFormBuilder config={config} onChange={setConfig} />
            : section === 'hero' ? <HeroSectionManager config={config} onChange={setConfig} />
            : section === 'why-tour360' ? <WhyTour360Manager config={config} onChange={setConfig} />
            : section === 'features' ? <SiteFeaturesTableTab config={config} onChangeConfig={updateConfig} />
            : section === 'languages' || section === 'currencies' ? <SiteRegionalTableTab mode={section} config={config} onChangeConfig={updateConfig} />
            : (
              <SiteSettingsNavTab
                section={section} groups={groups} selectedGroup={selectedGroup}
                onAddGroup={() => setDialogDraft({ mode: 'create', group: createBlankGroup('New menu group') })}
                onSelectGroup={(id) => { const g = groups.find((x) => x.id === id); setSelectedGroupIdState(id); if (g) setDialogDraft({ mode: 'edit', group: g }); }}
                onMoveGroup={(idx, dir) => updateGroups(moveArrayItem(groups, idx, dir))}
                onUpdateGroup={updateGroup} onAddLink={addLink} onUpdateLink={updateLink} onMoveLink={moveLink}
                onRequestDeleteGroup={(g) => setDeleteTarget({ kind: 'group', groupId: g.id, label: g.label })}
                onRequestDeleteLink={(groupId, link) => setDeleteTarget({ kind: 'link', groupId, linkId: link.id, label: link.label })}
              />
            )}

          <ConfirmDialog
            open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}
            title={deleteTarget?.kind === 'group' ? 'Delete navigation group?' : 'Delete navigation link?'}
            description={`Remove “${deleteTarget?.label ?? ''}” from the pending draft?`} confirmLabel="Delete" variant="danger"
            onConfirm={() => { if (deleteTarget?.kind === 'group') { removeGroup(deleteTarget.groupId); setDialogDraft(null); } if (deleteTarget?.kind === 'link' && deleteTarget.linkId) removeLink(deleteTarget.groupId, deleteTarget.linkId); setDeleteTarget(null); }}
          />

          <NavigationGroupDialog
            open={Boolean(dialogDraft)} mode={dialogDraft?.mode ?? 'edit'} type={section === 'header' ? 'header' : 'footer'}
            group={dialogDraft?.group ?? null} onClose={() => setDialogDraft(null)} onSave={saveGroupDialog}
            onDeleteGroup={() => dialogDraft && setDeleteTarget({ kind: 'group', groupId: dialogDraft.group.id, label: dialogDraft.group.label })}
          />
          <SiteConfigHistoryDialog open={historyOpen} accessToken={accessToken} onClose={() => setHistoryOpen(false)} onRestoreDraft={(draft) => setConfig(draft)} />
        </main>
      </div>
    </div>
  );
}
