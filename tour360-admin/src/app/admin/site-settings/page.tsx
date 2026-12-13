'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CURRENCIES,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_PUBLIC_SITE_CONFIG,
  ENDPOINTS,
  ICON_NAMES,
  SITE_FEATURES,
  SUPPORTED_LANGUAGES,
  type HeroBanner,
  type PublicSiteConfig,
  type PublicSiteNavGroup,
  type PublicSiteNavLink,
  type SiteFeatureFlags,
} from '@tour360/shared-contracts';
import { HeroSectionManager } from '@/components/site/HeroSectionManager';
import { HomepageSectionsManager } from '@/components/site/HomepageSectionsManager';
import { WhyTour360Manager } from '@/components/site/WhyTour360Manager';
import { AppIcon } from '@/components/ui/AppIcon';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { NavigationGroupDialog } from '@/components/site/NavigationGroupDialog';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

type SettingsSection = 'overview' | 'sections' | 'hero' | 'why-tour360' | 'features' | 'header' | 'footer' | 'languages' | 'currencies';

const inputClass = 'w-full rounded-xl border border-border bg-canvas px-3 py-2.5 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10';
const iconButtonClass = 'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-text-secondary transition hover:border-primary hover:bg-primary/5 hover:text-primary disabled:opacity-40';

function makeId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function Toggle({ checked, onChange, disabled = false, label }: { checked: boolean; onChange: (value: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full p-1 transition ${checked ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'} disabled:cursor-not-allowed disabled:opacity-50`}>
      <span className={`block h-4 w-4 rounded-full bg-white shadow-sm transition ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

function SectionButton({ active, icon, label, description, onClick }: { active: boolean; icon: 'globe' | 'layers' | 'sliders' | 'languages' | 'wallet' | 'tag' | 'calendar' | 'sparkles'; label: string; description: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} className={`flex w-full items-start gap-3 rounded-2xl p-3 text-left transition ${active ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-text-secondary hover:bg-elevated'}`}><span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${active ? 'bg-white/15' : 'bg-primary/10 text-primary'}`}><AppIcon name={icon} size={16} /></span><span className="min-w-0"><span className="block text-xs font-bold">{label}</span><span className={`mt-0.5 block text-[10px] leading-relaxed ${active ? 'text-white/70' : 'text-text-muted'}`}>{description}</span></span></button>;
}

function BlankGroup(): PublicSiteNavGroup {
  return { id: makeId('group'), label: 'New menu group', href: '/', enabled: true, links: [] };
}

export default function SiteSettingsPage() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((state) => state.accessToken);
  const pushToast = useToastStore((state) => state.pushToast);
  const queryClient = useQueryClient();
  const [section, setSection] = useState<SettingsSection>('overview');
  const [config, setConfig] = useState<PublicSiteConfig>(DEFAULT_PUBLIC_SITE_CONFIG);
  const [selectedGroupId, setSelectedGroupIdState] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'group' | 'link'; groupId: string; linkId?: string; label: string } | null>(null);
  const [groupEditorOpen, setGroupEditorOpen] = useState(false);
  const [groupEditorMode, setGroupEditorMode] = useState<'create' | 'edit'>('edit');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'settings', 'site-config'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<PublicSiteConfig>(ENDPOINTS.ADMIN.SETTINGS_SITE_CONFIG)).data,
  });

  useEffect(() => { if (data) setConfig(data); }, [data]);

  const saveMutation = useMutation({
    mutationFn: async () => (await apiClient.put<PublicSiteConfig>(ENDPOINTS.ADMIN.SETTINGS_SITE_CONFIG, config)).data,
    onSuccess: (saved) => {
      setConfig(saved);
      queryClient.invalidateQueries({ queryKey: ['public', 'site-config'] });
      pushToast({ variant: 'success', message: 'Site settings saved and audit recorded.' });
    },
    onError: (error) => pushToast({ variant: 'error', message: getErrorMessage(error) }),
  });

  const updateConfig = (patch: Partial<PublicSiteConfig>) => setConfig((current) => ({ ...current, ...patch }));
  const updateHero = (patch: Partial<PublicSiteConfig['hero']>) => updateConfig({ hero: { ...config.hero, ...patch } });

  const toggleFeature = (key: keyof SiteFeatureFlags, enabled: boolean) => {
    const features = { ...config.features, [key]: enabled };
    if (key === 'marketplace' && !enabled) features.productSales = false;
    if (key === 'tourBookings' && !enabled) {
      features.experience2d = false;
      features.live360 = false;
      features.webxrVr = false;
      features.historicalExperiences = false;
    }
    updateConfig({ features });
  };

  const activeGroupType = section === 'header' ? 'headerGroups' : 'footerGroups';
  const groups = config[activeGroupType];
  const selectedGroup = groups.find((group) => group.id === selectedGroupId) ?? groups[0];

  // Dialogs open only through an explicit user selection, never from a config/watch effect.
  const setSelectedGroupId = (id: string) => {
    setSelectedGroupIdState(id);
    setGroupEditorMode(groups.some((group) => group.id === id) ? 'edit' : 'create');
    setGroupEditorOpen(true);
  };

  useEffect(() => {
    if ((section === 'header' || section === 'footer') && !groups.some((group) => group.id === selectedGroupId)) {
      setSelectedGroupIdState(groups[0]?.id ?? '');
    }
  }, [section, groups, selectedGroupId]);

  const updateGroups = (nextGroups: PublicSiteNavGroup[]) => updateConfig({ [activeGroupType]: nextGroups } as Partial<PublicSiteConfig>);
  const updateGroup = (id: string, patch: Partial<PublicSiteNavGroup>) => updateGroups(groups.map((group) => group.id === id ? { ...group, ...patch } : group));
  const removeGroup = (id: string) => {
    const remaining = groups.filter((group) => group.id !== id);
    updateGroups(remaining);
    if (selectedGroupId === id) setSelectedGroupIdState(remaining[0]?.id ?? '');
  };
  const closeGroupEditor = () => {
    if (groupEditorMode === 'create' && selectedGroup?.label === 'New menu group') {
      removeGroup(selectedGroup.id);
    }
    setGroupEditorOpen(false);
  };
  const updateLink = (groupId: string, linkId: string, patch: Partial<PublicSiteNavLink>) => updateGroups(groups.map((group) => group.id === groupId ? { ...group, links: group.links.map((link) => link.id === linkId ? { ...link, ...patch } : link) } : group));
  const addLink = (groupId: string) => updateGroups(groups.map((group) => group.id === groupId ? { ...group, links: [...group.links, { id: makeId('link'), label: 'New link', href: '/', enabled: true, ...(activeGroupType === 'headerGroups' ? { icon: 'globe' as const, description: '' } : {}) }] } : group));
  const removeLink = (groupId: string, linkId: string) => updateGroups(groups.map((group) => group.id === groupId ? { ...group, links: group.links.filter((link) => link.id !== linkId) } : group));

  const enabledFeatureCount = Object.values(config.features).filter(Boolean).length;
  const enabledGroupCount = [...config.headerGroups, ...config.footerGroups].filter((group) => group.enabled).length;
  const sections: Array<{ key: SettingsSection; label: string; icon: 'globe' | 'layers' | 'sliders' | 'languages' | 'wallet' | 'tag' | 'calendar' | 'sparkles'; description: string }> = [
    { key: 'overview', label: 'Overview', icon: 'globe', description: 'Health and publishing status' },
    { key: 'hero', label: 'Hero & banners', icon: 'calendar', description: 'Homepage visual experience' },
    { key: 'sections', label: 'Homepage Sections', icon: 'layers', description: 'Toggle, reorder & edit every band' },
    { key: 'why-tour360', label: 'Why Tour360', icon: 'sparkles', description: 'Feature cards and section content' },
    { key: 'features', label: 'Features', icon: 'sliders', description: 'Public modules and dependencies' },
    { key: 'header', label: 'Header navigation', icon: 'layers', description: 'Menus, links, and order' },
    { key: 'footer', label: 'Footer navigation', icon: 'layers', description: 'Footer groups and links' },
    { key: 'languages', label: 'Languages', icon: 'languages', description: 'Translation availability' },
    { key: 'currencies', label: 'Currencies', icon: 'wallet', description: 'Pricing and checkout options' },
  ];

  const languageRows = useMemo(() => SUPPORTED_LANGUAGES, []);
  const currencyRows = useMemo(() => Object.values(CURRENCIES), []);

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary">Control center</p><h1 className="mt-2 text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl">Site Settings</h1><p className="mt-1 max-w-2xl text-sm text-text-muted">Manage every customer-facing setting from one governed, auditable workspace.</p></div>
        <button type="button" onClick={() => saveMutation.mutate()} disabled={isLoading || saveMutation.isPending} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-bold text-white shadow-lg shadow-primary/20 transition hover:bg-primary-hover disabled:opacity-50"><AppIcon name="upload" size={15} />{saveMutation.isPending ? 'Publishing...' : 'Publish changes'}</button>
      </header>

      <div className="space-y-5">
        <nav aria-label="Site settings sections" className="overflow-x-auto rounded-2xl border border-border/80 bg-surface p-2 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
          <div className="flex min-w-max gap-1">
            {sections.map((item) => <button key={item.key} type="button" onClick={() => setSection(item.key)} aria-current={section === item.key ? 'page' : undefined} className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${section === item.key ? 'bg-primary text-white shadow-md shadow-primary/20' : 'text-text-secondary hover:bg-elevated hover:text-text-primary'}`}><AppIcon name={item.icon} size={15} /><span>{item.label}</span></button>)}
          </div>
        </nav>
        <div className="rounded-2xl border border-info/20 bg-info-bg px-4 py-3 text-xs text-info"><span className="font-bold">Publishing model:</span> Changes stay local until you publish. Every publish is validated and audit logged.</div>

        <main className="site-settings-main min-w-0 space-y-5">
          {isLoading ? <div className="h-[520px] animate-pulse rounded-3xl bg-elevated" /> : section === 'overview' ? (
            <section className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><KpiStatCard title="Site status" value="Live" deltaText="Public configuration active" icon="globe" variant="blue" /><KpiStatCard title="Enabled features" value={`${enabledFeatureCount}/${SITE_FEATURES.length}`} deltaText="Customer modules" icon="checkCircle" variant="green" /><KpiStatCard title="Navigation groups" value={String(enabledGroupCount)} deltaText="Header and footer" icon="layers" variant="purple" /><KpiStatCard title="Hero banners" value={String(config.hero.banners.length)} deltaText={`${config.hero.banners.filter((banner) => banner.enabled).length} published`} icon="calendar" variant="amber" /></div>
              <div className="rounded-3xl border border-border/80 bg-surface p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-7"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-primary">Quick health check</p><h2 className="mt-2 text-xl font-extrabold tracking-tight text-text-primary">Your public site configuration is ready</h2><p className="mt-1 max-w-2xl text-sm leading-relaxed text-text-muted">Use the sections on the left to control what visitors see and which new customer actions are available.</p></div><StatusBadge status="active" /></div><div className="mt-6 grid gap-3 md:grid-cols-3"><div className="rounded-2xl bg-elevated/60 p-4"><p className="text-xs font-bold text-text-primary">Feature dependencies</p><p className="mt-1 text-xs leading-relaxed text-text-muted">Marketplace and tour experience dependencies are validated before publishing.</p></div><div className="rounded-2xl bg-elevated/60 p-4"><p className="text-xs font-bold text-text-primary">Safe public output</p><p className="mt-1 text-xs leading-relaxed text-text-muted">The public API receives only enabled, customer-safe configuration.</p></div><div className="rounded-2xl bg-elevated/60 p-4"><p className="text-xs font-bold text-text-primary">Audit trail</p><p className="mt-1 text-xs leading-relaxed text-text-muted">Every published change is stored with before and after values.</p></div></div></div>
            </section>
          ) : section === 'sections' ? (
            <HomepageSectionsManager
              sections={config.homepageSections ?? DEFAULT_HOMEPAGE_SECTIONS}
              onChange={(homepageSections) => setConfig({ ...config, homepageSections })}
            />
          ) : section === 'hero' ? <HeroSectionManager config={config} onChange={setConfig} /> : section === 'why-tour360' ? <WhyTour360Manager config={config} onChange={setConfig} /> : section === 'features' ? (
            <section className="space-y-4"><div><h2 className="text-xl font-extrabold tracking-tight text-text-primary">Public features</h2><p className="mt-1 text-sm text-text-muted">Toggle modules without removing existing bookings, orders, or support history.</p></div><div className="overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-[0_8px_30px_rgba(15,23,42,0.04)]"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-elevated/50 text-[10px] font-extrabold uppercase tracking-wider text-text-muted"><tr><th className="px-5 py-4">Feature</th><th className="px-5 py-4">Description</th><th className="px-5 py-4">Dependency</th><th className="px-5 py-4 text-right">Status</th></tr></thead><tbody className="divide-y divide-border/70">{SITE_FEATURES.map((feature) => { const key = feature.key as keyof SiteFeatureFlags; const dependency = key === 'productSales' ? 'Marketplace' : ['experience2d', 'live360', 'webxrVr', 'historicalExperiences'].includes(key) ? 'Tour bookings' : 'None'; const locked = (key === 'productSales' && !config.features.marketplace) || (dependency === 'Tour bookings' && !config.features.tourBookings); return <tr key={feature.key} className="transition hover:bg-primary/[0.025]"><td className="px-5 py-4"><p className="font-bold text-text-primary">{feature.label}</p><p className="mt-1 text-[11px] text-text-muted">{key}</p></td><td className="max-w-md px-5 py-4 text-xs leading-relaxed text-text-secondary">{feature.description}</td><td className="px-5 py-4 text-xs text-text-muted">{dependency}{locked && <span className="mt-1 block font-semibold text-warning">Enable dependency first</span>}</td><td className="px-5 py-4 text-right"><div className="flex items-center justify-end gap-3"><StatusBadge status={config.features[key] ? 'active' : 'suspended'} /><Toggle checked={config.features[key]} disabled={locked} label={`Toggle ${feature.label}`} onChange={(value) => toggleFeature(key, value)} /></div></td></tr>; })}</tbody></table></div></section>
          ) : section === 'languages' || section === 'currencies' ? (
            <section className="space-y-4"><div><h2 className="text-xl font-extrabold tracking-tight text-text-primary">{section === 'languages' ? 'Languages' : 'Currencies'}</h2><p className="mt-1 text-sm text-text-muted">Only activate entries with complete translation, payment, pricing, and FX support.</p></div><div className="overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-[0_8px_30px_rgba(15,23,42,0.04)]"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-elevated/50 text-[10px] font-extrabold uppercase tracking-wider text-text-muted"><tr><th className="px-5 py-4">{section === 'languages' ? 'Language' : 'Currency'}</th><th className="px-5 py-4">Code</th><th className="px-5 py-4">Readiness</th><th className="px-5 py-4 text-right">Public status</th></tr></thead><tbody className="divide-y divide-border/70">{(section === 'languages' ? languageRows : currencyRows).map((item) => { const code = item.code; const enabled = section === 'languages' ? config.enabledLanguages.includes(code as never) : config.enabledCurrencies.includes(code as never); return <tr key={code} className="transition hover:bg-primary/[0.025]"><td className="px-5 py-4 font-bold text-text-primary">{'nativeLabel' in item ? item.nativeLabel : `${item.symbol} ${item.name}`}</td><td className="px-5 py-4 font-mono text-xs text-text-secondary">{code.toUpperCase()}</td><td className="px-5 py-4 text-xs text-text-muted">{'nativeLabel' in item ? 'Translation catalog available' : `${item.defaultGateway} gateway · ${item.minorUnitDigits} decimals`}</td><td className="px-5 py-4 text-right"><div className="flex items-center justify-end gap-3"><StatusBadge status={enabled ? 'active' : 'suspended'} /><Toggle checked={enabled} disabled={section === 'languages' && code === 'en' && enabled} label={`Toggle ${code}`} onChange={(value) => { const key = section === 'languages' ? 'enabledLanguages' : 'enabledCurrencies'; const values = config[key] as string[]; updateConfig({ [key]: value ? [...values, code] : values.filter((valueItem) => valueItem !== code) } as Partial<PublicSiteConfig>); }} /></div></td></tr>; })}</tbody></table></div></section>
          ) : (
            <section className="space-y-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-extrabold tracking-tight text-text-primary">{section === 'header' ? 'Header navigation' : 'Footer navigation'}</h2><p className="mt-1 text-sm text-text-muted">Create, rename, activate, reorder, and manage every public link group.</p></div><button type="button" onClick={() => { const group = BlankGroup(); updateGroups([...groups, group]); setSelectedGroupId(group.id); }} className="inline-flex items-center gap-2 rounded-xl bg-primary px-3.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-primary/15 hover:bg-primary-hover"><AppIcon name="plus" size={15} /> Add group</button></div><div className="overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-[0_8px_30px_rgba(15,23,42,0.04)]"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-elevated/50 text-[10px] font-extrabold uppercase tracking-wider text-text-muted"><tr><th className="px-5 py-4">Group</th><th className="px-5 py-4">Destination</th><th className="px-5 py-4">Links</th><th className="px-5 py-4">Status</th><th className="px-5 py-4 text-right">Actions</th></tr></thead><tbody className="divide-y divide-border/70">{groups.map((group) => <tr key={group.id} className={`transition hover:bg-primary/[0.025] ${selectedGroup?.id === group.id ? 'bg-primary/[0.035]' : ''}`}><td className="px-5 py-4"><button type="button" onClick={() => setSelectedGroupId(group.id)} className="text-left"><p className="font-bold text-text-primary hover:text-primary">{group.label}</p><p className="mt-1 text-[11px] text-text-muted">{group.id}</p></button></td><td className="px-5 py-4 font-mono text-xs text-text-secondary">{group.href}</td><td className="px-5 py-4 text-xs text-text-muted">{group.links.length} links</td><td className="px-5 py-4"><StatusBadge status={group.enabled ? 'active' : 'suspended'} /></td><td className="px-5 py-4"><div className="flex justify-end gap-1.5"><button type="button" title="Edit group" aria-label="Edit group" onClick={() => setSelectedGroupId(group.id)} className={iconButtonClass}><AppIcon name="sliders" size={14} /></button><button type="button" title={group.enabled ? 'Deactivate group' : 'Activate group'} aria-label={group.enabled ? 'Deactivate group' : 'Activate group'} onClick={() => updateGroup(group.id, { enabled: !group.enabled })} className={iconButtonClass}><AppIcon name={group.enabled ? 'eye' : 'eye'} size={14} /></button><button type="button" title="Delete group" aria-label="Delete group" onClick={() => setDeleteTarget({ kind: 'group', groupId: group.id, label: group.label })} className={`${iconButtonClass} text-danger hover:border-danger`}><AppIcon name="trash" size={14} /></button></div></td></tr>)}</tbody></table></div>{selectedGroup && <div className="rounded-3xl border border-border/80 bg-surface p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-7"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-primary">Group editor</p><h3 className="mt-1 text-lg font-extrabold text-text-primary">{selectedGroup.label}</h3></div><Toggle checked={selectedGroup.enabled} label="Toggle group visibility" onChange={(value) => updateGroup(selectedGroup.id, { enabled: value })} /></div><div className="mt-5 grid gap-4 md:grid-cols-2"><label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">Group label<input className={inputClass} value={selectedGroup.label} onChange={(e) => updateGroup(selectedGroup.id, { label: e.target.value })} /></label><label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">Destination URL<input className={inputClass} value={selectedGroup.href} onChange={(e) => updateGroup(selectedGroup.id, { href: e.target.value })} /></label></div><div className="mt-7 border-t border-border/70 pt-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h4 className="text-sm font-extrabold text-text-primary">Links in this group</h4><p className="mt-1 text-xs text-text-muted">Each link is editable and can be activated independently.</p></div><button type="button" onClick={() => addLink(selectedGroup.id)} className={iconButtonClass} title="Add link" aria-label="Add link"><AppIcon name="plus" size={15} /></button></div><div className="mt-4 space-y-3">{selectedGroup.links.map((link) => <div key={link.id} className="grid gap-3 rounded-2xl border border-border/70 bg-elevated/20 p-3 md:grid-cols-[1fr_1.3fr_auto] md:items-end"><label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Label<input className={inputClass} value={link.label} onChange={(e) => updateLink(selectedGroup.id, link.id, { label: e.target.value })} /></label><label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Local URL<input className={inputClass} value={link.href} onChange={(e) => updateLink(selectedGroup.id, link.id, { href: e.target.value })} /></label><div className="flex items-center justify-end gap-2"><Toggle checked={link.enabled} label={`Toggle ${link.label}`} onChange={(value) => updateLink(selectedGroup.id, link.id, { enabled: value })} /><button type="button" title="Delete link" aria-label="Delete link" onClick={() => setDeleteTarget({ kind: 'link', groupId: selectedGroup.id, linkId: link.id, label: link.label })} className={`${iconButtonClass} text-danger hover:border-danger`}><AppIcon name="trash" size={14} /></button></div></div>)}{selectedGroup.links.length === 0 && <p className="rounded-2xl bg-elevated/50 p-5 text-center text-xs text-text-muted">No links yet. Add the first link to this group.</p>}</div></div></div>}<ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title={deleteTarget?.kind === 'group' ? 'Delete navigation group?' : 'Delete navigation link?'} description={`This will remove “${deleteTarget?.label ?? ''}” from the pending site configuration. Publish changes only when you are ready.`} confirmLabel="Delete" variant="danger" onConfirm={() => { if (deleteTarget?.kind === 'group') removeGroup(deleteTarget.groupId); if (deleteTarget?.kind === 'link' && deleteTarget.linkId) removeLink(deleteTarget.groupId, deleteTarget.linkId); setDeleteTarget(null); }} /></section>
          )}
          <NavigationGroupDialog
            open={groupEditorOpen}
            mode={groupEditorMode}
            type={section === 'header' ? 'header' : 'footer'}
            group={selectedGroup}
            onClose={closeGroupEditor}
            onChangeGroup={(patch) => selectedGroup && updateGroup(selectedGroup.id, patch)}
            onAddLink={() => selectedGroup && addLink(selectedGroup.id)}
            onChangeLink={(linkId, patch) => selectedGroup && updateLink(selectedGroup.id, linkId, patch)}
            onDeleteGroup={() => selectedGroup && setDeleteTarget({ kind: 'group', groupId: selectedGroup.id, label: selectedGroup.label })}
            onDeleteLink={(link) => selectedGroup && setDeleteTarget({ kind: 'link', groupId: selectedGroup.id, linkId: link.id, label: link.label })}
          />
        </main>
      </div>
    </div>
  );
}
