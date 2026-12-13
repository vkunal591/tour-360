'use client';

import React, { useMemo, useState } from 'react';
import {
  ENDPOINTS,
  SITE_FEATURES,
  type HeroBanner,
  type PublicSiteConfig,
} from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { RowActionMenu, type RowActionItem } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { PUBLIC_SITE_HERO_MEDIA_OWNER_ID, uploadMediaFile } from '@/lib/mediaUpload';
import { useToastStore } from '@/store/useToastStore';

const inputClass = 'mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-text-primary outline-none focus:border-primary';
const buttonClass = 'inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-semibold text-text-secondary transition hover:border-primary hover:text-primary disabled:opacity-50';

function makeId() {
  return `hero-${crypto.randomUUID().slice(0, 8)}`;
}

function newBanner(sortOrder: number): HeroBanner {
  return {
    id: makeId(),
    name: '',
    eyebrow: '',
    title: '',
    subtitle: '',
    desktopImageUrl: '',
    mobileImageUrl: '',
    altText: '',
    enabled: false,
    sortOrder,
    defaultYaw: 0,
    defaultPitch: 0,
    hotspots: [],
  };
}

function BannerActions({ actions }: { actions: RowActionItem[] }) {
  const visible = actions.filter((action) => !action.hidden);
  const primary = visible.slice(0, 4);
  const overflow = visible.slice(4);
  return (
    <div className="flex items-center justify-end gap-1.5">
      {primary.map((action) => (
        <button
          key={action.label}
          type="button"
          title={action.label}
          aria-label={action.label}
          onClick={action.onClick}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border transition hover:border-primary hover:text-primary ${action.variant === 'danger' ? 'text-danger hover:border-danger' : 'text-text-secondary'}`}
        >
          {action.icon && <AppIcon name={action.icon} size={13} />}
        </button>
      ))}
      {overflow.length > 0 && <RowActionMenu actions={overflow} />}
    </div>
  );
}

export function HeroSectionManager({
  config,
  onChange,
}: {
  config: PublicSiteConfig;
  onChange: (next: PublicSiteConfig) => void;
}) {
  const { getErrorMessage } = useAppTranslation();
  const pushToast = useToastStore((state) => state.pushToast);
  const [selectedId, setSelectedId] = useState(config.hero.banners[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [uploading, setUploading] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<'create' | 'edit'>('edit');
  const [deleteTarget, setDeleteTarget] = useState<HeroBanner | null>(null);

  const banners = useMemo(
    () => config.hero.banners.slice().sort((a, b) => a.sortOrder - b.sortOrder),
    [config.hero.banners],
  );
  const filteredBanners = useMemo(() => {
    const query = search.trim().toLowerCase();
    return banners.filter((banner) => !query || [banner.name, banner.title, banner.eyebrow].some((value) => value?.toLowerCase().includes(query)));
  }, [banners, search]);
  const pagedBanners = paginateRows(filteredBanners, page, pageSize);
  const selectedBanner = config.hero.banners.find((banner) => banner.id === selectedId) ?? banners[0];

  const updateHero = (patch: Partial<PublicSiteConfig['hero']>) =>
    onChange({ ...config, hero: { ...config.hero, ...patch } });

  const updateBanner = (id: string, patch: Partial<HeroBanner>) => {
    updateHero({ banners: config.hero.banners.map((banner) => banner.id === id ? { ...banner, ...patch } : banner) });
  };

  const addBanner = () => {
    const banner = newBanner(config.hero.banners.length);
    updateHero({ banners: [...config.hero.banners, banner] });
    setSelectedId(banner.id);
    setEditorMode('create');
    setEditorOpen(true);
  };

  const removeBanner = (id: string) => {
    const remaining = config.hero.banners.filter((banner) => banner.id !== id);
    updateHero({ banners: remaining });
    if (selectedId === id) setSelectedId(remaining[0]?.id ?? '');
  };

  const duplicateBanner = (banner: HeroBanner) => {
    const copy = { ...banner, id: makeId(), name: `${banner.name} copy`, enabled: false, sortOrder: config.hero.banners.length };
    updateHero({ banners: [...config.hero.banners, copy] });
    setSelectedId(copy.id);
  };

  const uploadMedia = async (banner: HeroBanner, file: File, target: 'desktopImageUrl' | 'mobileImageUrl') => {
    const key = `${banner.id}:${target}`;
    setUploading(key);
    try {
      const upload = await uploadMediaFile({
        file,
        ownerType: 'site_hero',
        ownerId: PUBLIC_SITE_HERO_MEDIA_OWNER_ID,
        assetType: 'image',
      });
      updateBanner(banner.id, { [target]: upload.cdnUrl });
      pushToast({ variant: 'success', message: '360° media uploaded to R2. Save site configuration to publish changes.' });
    } catch (error) {
      pushToast({ variant: 'error', message: getErrorMessage(error) });
    } finally {
      setUploading(null);
    }
  };

  const actionsFor = (banner: HeroBanner): RowActionItem[] => [
    { label: 'Edit', icon: 'sliders', onClick: () => { setSelectedId(banner.id); setEditorMode('edit'); setEditorOpen(true); } },
    { label: banner.enabled ? 'Unpublish' : 'Publish', icon: 'eye', variant: banner.enabled ? 'default' : 'success', onClick: () => updateBanner(banner.id, { enabled: !banner.enabled }) },
    { label: 'Duplicate', icon: 'plus', onClick: () => duplicateBanner(banner) },
    { label: 'Move up', icon: 'chevronLeft', hidden: banner.sortOrder === 0, onClick: () => updateBanner(banner.id, { sortOrder: Math.max(0, banner.sortOrder - 1) }) },
    { label: 'Delete', icon: 'trash', variant: 'danger', onClick: () => setDeleteTarget(banner) },
  ];

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-text-primary">Hero Section</h2>
          <p className="mt-1 max-w-2xl text-xs text-text-muted">Use the table to manage banners. Add and edit banners in a focused form dialog.</p>
        </div>
        <button type="button" onClick={addBanner} className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-bold text-white hover:bg-primary-hover"><AppIcon name="plus" size={14} /> Add banner</button>
      </div>

      <div className="grid gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary"><input type="checkbox" checked={config.hero.enabled} onChange={(e) => updateHero({ enabled: e.target.checked })} className="h-4 w-4 accent-primary" />Hero enabled</label>
        <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary"><input type="checkbox" checked={config.hero.autoRotate} onChange={(e) => updateHero({ autoRotate: e.target.checked })} className="h-4 w-4 accent-primary" />Auto rotate</label>
        <label className="text-xs font-semibold text-text-secondary">Rotation seconds<input type="number" min={3} max={60} value={config.hero.rotationIntervalSeconds} onChange={(e) => updateHero({ rotationIntervalSeconds: Number(e.target.value) })} className={inputClass} /></label>
        <label className="text-xs font-semibold text-text-secondary">Overlay opacity<input type="number" min={0} max={0.9} step={0.05} value={config.hero.overlayOpacity} onChange={(e) => updateHero({ overlayOpacity: Number(e.target.value) })} className={inputClass} /></label>
        <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary"><input type="checkbox" checked={config.hero.showControls} onChange={(e) => updateHero({ showControls: e.target.checked })} className="h-4 w-4 accent-primary" />Show controls</label>
        <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary"><input type="checkbox" checked={config.hero.showSearch} onChange={(e) => updateHero({ showSearch: e.target.checked })} className="h-4 w-4 accent-primary" />Show search</label>
      </div>

      <DataTableCard title="Hero banners" subtitle="Published banners are filtered by status and feature availability on the public site." searchPlaceholder="Search banner name or headline..." searchValue={search} onSearchChange={setSearch} onReset={() => setSearch('')} totalItems={filteredBanners.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}>
        <table className="w-full min-w-[850px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted"><tr><th className="px-4 py-3">Banner</th><th className="px-4 py-3">Image</th><th className="px-4 py-3">Feature</th><th className="px-4 py-3">Order</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-border">
            {pagedBanners.map((banner) => <tr key={banner.id} className={`hover:bg-elevated/40 ${selectedId === banner.id ? 'bg-primary/5' : ''}`}>
              <td className="px-4 py-3"><button type="button" onClick={() => { setSelectedId(banner.id); setEditorMode('edit'); setEditorOpen(true); }} className="text-left"><p className="font-semibold text-text-primary hover:text-primary">{banner.name}</p><p className="text-[11px] text-text-muted">{banner.title}</p></button></td>
              <td className="px-4 py-3"><div className="flex items-center gap-2">{banner.desktopImageUrl ? <img src={banner.desktopImageUrl} alt="" className="h-10 w-16 rounded object-cover" /> : <span className="flex h-10 w-16 items-center justify-center rounded bg-elevated text-[10px] text-text-muted">No media</span>}<span className="max-w-[180px] truncate text-[11px] text-text-muted">{banner.desktopImageUrl || 'Upload required'}</span></div></td>
              <td className="px-4 py-3 text-text-secondary">{SITE_FEATURES.find((feature) => feature.key === banner.featureKey)?.label ?? 'Always available'}</td>
              <td className="px-4 py-3 tabular-nums text-text-secondary">{banner.sortOrder + 1}</td>
              <td className="px-4 py-3"><StatusBadge status={banner.enabled ? 'active' : 'suspended'} /></td>
              <td className="px-4 py-3"><BannerActions actions={actionsFor(banner)} /></td>
            </tr>)}
          </tbody>
        </table>
      </DataTableCard>

      {selectedBanner ? <ResponsiveDialog open={editorOpen} onClose={() => setEditorOpen(false)} title={editorMode === 'create' ? 'Add hero banner' : `Edit ${selectedBanner.name}`} subtitle="Configure content, media, targeting, and publishing options." size="xl" footer={<><button type="button" onClick={() => setEditorOpen(false)} className="rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-bold text-text-secondary hover:bg-elevated">Cancel</button><button type="button" onClick={() => setEditorOpen(false)} className="rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white hover:bg-primary-hover">Done editing</button></>}>
      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4"><div><p className="text-[11px] font-bold uppercase tracking-wider text-primary">Banner editor</p><h3 className="mt-1 text-base font-bold text-text-primary">{selectedBanner.name}</h3></div><button type="button" onClick={() => setDeleteTarget(selectedBanner)} className={`${buttonClass} text-danger hover:border-danger`}><AppIcon name="trash" size={14} /> Delete banner</button></div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="text-xs font-semibold text-text-secondary">Internal name<input className={inputClass} value={selectedBanner.name} onChange={(e) => updateBanner(selectedBanner.id, { name: e.target.value })} /></label>
          <label className="text-xs font-semibold text-text-secondary">Eyebrow<input className={inputClass} value={selectedBanner.eyebrow ?? ''} onChange={(e) => updateBanner(selectedBanner.id, { eyebrow: e.target.value })} /></label>
          <label className="text-xs font-semibold text-text-secondary">Headline<input className={inputClass} value={selectedBanner.title} onChange={(e) => updateBanner(selectedBanner.id, { title: e.target.value })} /></label>
          <label className="text-xs font-semibold text-text-secondary">Subtitle<input className={inputClass} value={selectedBanner.subtitle ?? ''} onChange={(e) => updateBanner(selectedBanner.id, { subtitle: e.target.value })} /></label>
          <label className="text-xs font-semibold text-text-secondary md:col-span-2">Alt text<input className={inputClass} value={selectedBanner.altText} onChange={(e) => updateBanner(selectedBanner.id, { altText: e.target.value })} /></label>
          <label className="text-xs font-semibold text-text-secondary">Required feature<select className={inputClass} value={selectedBanner.featureKey ?? ''} onChange={(e) => updateBanner(selectedBanner.id, { featureKey: (e.target.value || undefined) as HeroBanner['featureKey'] })}><option value="">Always available</option>{SITE_FEATURES.map((feature) => <option key={feature.key} value={feature.key}>{feature.label}</option>)}</select></label>
          <label className="text-xs font-semibold text-text-secondary">Sort order<input type="number" min={0} value={selectedBanner.sortOrder} onChange={(e) => updateBanner(selectedBanner.id, { sortOrder: Number(e.target.value) })} className={inputClass} /></label>
          <label className="text-xs font-semibold text-text-secondary">Primary CTA label<input className={inputClass} value={selectedBanner.primaryCta?.label ?? ''} onChange={(e) => updateBanner(selectedBanner.id, { primaryCta: e.target.value ? { label: e.target.value, href: selectedBanner.primaryCta?.href ?? '/' } : undefined })} /></label>
          <label className="text-xs font-semibold text-text-secondary">Primary CTA local URL<input className={inputClass} value={selectedBanner.primaryCta?.href ?? ''} onChange={(e) => updateBanner(selectedBanner.id, { primaryCta: e.target.value ? { label: selectedBanner.primaryCta?.label ?? 'Explore now', href: e.target.value } : undefined })} placeholder="/destinations" /></label>
          <div className="rounded-lg border border-border p-3 md:col-span-2"><label className="text-xs font-semibold text-text-secondary">Desktop 360° panorama (equirectangular image)<input type="file" accept="image/*" disabled={uploading !== null} onChange={(e) => { const file = e.target.files?.[0]; if (file) void uploadMedia(selectedBanner, file, 'desktopImageUrl'); }} className="mt-2 block w-full text-xs" /></label>{selectedBanner.desktopImageUrl && <img src={selectedBanner.desktopImageUrl} alt={selectedBanner.altText} className="mt-2 h-36 w-full rounded-lg object-cover" />}<p className="mt-2 truncate text-[11px] text-text-muted">{uploading === `${selectedBanner.id}:desktopImageUrl` ? 'Uploading to Cloudflare R2…' : selectedBanner.desktopImageUrl || 'No 360° media uploaded yet'}</p></div>
          <div className="rounded-lg border border-border p-3"><label className="text-xs font-semibold text-text-secondary">Mobile panorama<input type="file" accept="image/*" disabled={uploading !== null} onChange={(e) => { const file = e.target.files?.[0]; if (file) void uploadMedia(selectedBanner, file, 'mobileImageUrl'); }} className="mt-2 block w-full text-xs" /></label><p className="mt-2 truncate text-[11px] text-text-muted">{uploading === `${selectedBanner.id}:mobileImageUrl` ? 'Uploading…' : selectedBanner.mobileImageUrl || 'Uses desktop panorama'}</p></div>
          <label className="text-xs font-semibold text-text-secondary">Default yaw<input type="number" min={-360} max={360} value={selectedBanner.defaultYaw} onChange={(e) => updateBanner(selectedBanner.id, { defaultYaw: Number(e.target.value) })} className={inputClass} /></label>
          <label className="text-xs font-semibold text-text-secondary">Default pitch<input type="number" min={-90} max={90} value={selectedBanner.defaultPitch} onChange={(e) => updateBanner(selectedBanner.id, { defaultPitch: Number(e.target.value) })} className={inputClass} /></label>
        </div>
        <div className="mt-5 border-t border-border pt-4">
          <div className="mb-3 flex items-center justify-between gap-3"><div><h4 className="text-sm font-bold text-text-primary">Panorama hotspots</h4><p className="text-[11px] text-text-muted">Place points within the 360° view and link them to real site pages.</p></div><button type="button" disabled={selectedBanner.hotspots.length >= 12} onClick={() => updateBanner(selectedBanner.id, { hotspots: [...selectedBanner.hotspots, { id: makeId(), yawDeg: 0, pitchDeg: 0, title: '', description: '', tag: '', cta: { label: 'Explore', href: '/destinations' } }] })} className={buttonClass}><AppIcon name="plus" size={13} /> Add hotspot</button></div>
          {selectedBanner.hotspots.length === 0 ? <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-text-muted">No hotspots configured.</p> : <div className="space-y-3">{selectedBanner.hotspots.map((hotspot, index) => <div key={hotspot.id} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2 lg:grid-cols-4"><label className="text-xs font-semibold text-text-secondary">Hotspot title<input className={inputClass} value={hotspot.title} onChange={(e) => updateBanner(selectedBanner.id, { hotspots: selectedBanner.hotspots.map((item) => item.id === hotspot.id ? { ...item, title: e.target.value } : item) })} /></label><label className="text-xs font-semibold text-text-secondary">Tag<input className={inputClass} value={hotspot.tag ?? ''} onChange={(e) => updateBanner(selectedBanner.id, { hotspots: selectedBanner.hotspots.map((item) => item.id === hotspot.id ? { ...item, tag: e.target.value } : item) })} /></label><label className="text-xs font-semibold text-text-secondary">Yaw<input type="number" min={-360} max={360} className={inputClass} value={hotspot.yawDeg} onChange={(e) => updateBanner(selectedBanner.id, { hotspots: selectedBanner.hotspots.map((item) => item.id === hotspot.id ? { ...item, yawDeg: Number(e.target.value) } : item) })} /></label><label className="text-xs font-semibold text-text-secondary">Pitch<input type="number" min={-90} max={90} className={inputClass} value={hotspot.pitchDeg} onChange={(e) => updateBanner(selectedBanner.id, { hotspots: selectedBanner.hotspots.map((item) => item.id === hotspot.id ? { ...item, pitchDeg: Number(e.target.value) } : item) })} /></label><label className="text-xs font-semibold text-text-secondary sm:col-span-2">Description<textarea rows={2} className={inputClass} value={hotspot.description ?? ''} onChange={(e) => updateBanner(selectedBanner.id, { hotspots: selectedBanner.hotspots.map((item) => item.id === hotspot.id ? { ...item, description: e.target.value } : item) })} /></label><label className="text-xs font-semibold text-text-secondary">CTA label<input className={inputClass} value={hotspot.cta?.label ?? ''} onChange={(e) => updateBanner(selectedBanner.id, { hotspots: selectedBanner.hotspots.map((item) => item.id === hotspot.id ? { ...item, cta: { label: e.target.value, href: item.cta?.href ?? '' } } : item) })} /></label><label className="text-xs font-semibold text-text-secondary">CTA local URL<input className={inputClass} placeholder="/destinations" value={hotspot.cta?.href ?? ''} onChange={(e) => updateBanner(selectedBanner.id, { hotspots: selectedBanner.hotspots.map((item) => item.id === hotspot.id ? { ...item, cta: { label: item.cta?.label ?? '', href: e.target.value } } : item) })} /></label><div className="flex justify-end sm:col-span-2 lg:col-span-4"><button type="button" onClick={() => updateBanner(selectedBanner.id, { hotspots: selectedBanner.hotspots.filter((item) => item.id !== hotspot.id) })} className={`${buttonClass} text-danger hover:border-danger`}><AppIcon name="trash" size={13} /> Remove hotspot {index + 1}</button></div></div>)}</div>}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border pt-4"><label className="flex items-center gap-2 text-xs font-semibold text-text-secondary"><input type="checkbox" checked={selectedBanner.enabled} onChange={(e) => updateBanner(selectedBanner.id, { enabled: e.target.checked })} className="h-4 w-4 accent-primary" />Published</label><button type="button" onClick={() => duplicateBanner(selectedBanner)} className={buttonClass}><AppIcon name="plus" size={14} /> Duplicate banner</button></div>
      </div></ResponsiveDialog> : <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-text-muted">Add a banner to begin.</div>}
      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Delete hero banner?" description={`This will remove “${deleteTarget?.name ?? ''}” from the pending site configuration. Publish changes only if you want this deletion to go live.`} confirmLabel="Delete banner" variant="danger" onConfirm={() => { if (deleteTarget) removeBanner(deleteTarget.id); setDeleteTarget(null); setEditorOpen(false); }} />
    </section>
  );
}
