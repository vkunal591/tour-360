'use client';

import React, { useMemo, useState } from 'react';
import { SITE_FEATURES, type HeroBanner, type PublicSiteConfig } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { RowActionMenu, type RowActionItem } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAppTranslation } from '@/lib/i18n';
import { PUBLIC_SITE_HERO_MEDIA_OWNER_ID, uploadMediaFile } from '@/lib/mediaUpload';
import { useToastStore } from '@/store/useToastStore';
import { HeroBannerEditorDialog } from './helpers/HeroBannerEditorDialog';

const inputClass =
  'mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-text-primary outline-none focus:border-primary';

const makeId = () => `hero-${crypto.randomUUID().slice(0, 8)}`;

function newBanner(sortOrder: number): HeroBanner {
  return {
    id: makeId(), name: '', eyebrow: '', title: '', subtitle: '',
    desktopImageUrl: '', mobileImageUrl: '', altText: '', enabled: false,
    sortOrder, defaultYaw: 0, defaultPitch: 0, hotspots: [],
  };
}

function BannerActions({ actions }: { actions: RowActionItem[] }) {
  const visible = actions.filter((action) => !action.hidden);
  const primary = visible.slice(0, 4);
  const overflow = visible.slice(4);
  return (
    <div className="flex items-center justify-end gap-1.5">
      {primary.map((action) => (
        <button key={action.label} type="button" title={action.label} aria-label={action.label} onClick={action.onClick} className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border transition hover:border-primary hover:text-primary ${action.variant === 'danger' ? 'text-danger hover:border-danger' : 'text-text-secondary'}`}>
          {action.icon && <AppIcon name={action.icon} size={13} />}
        </button>
      ))}
      {overflow.length > 0 && <RowActionMenu actions={overflow} />}
    </div>
  );
}

export function HeroSectionManager({ config, onChange }: { config: PublicSiteConfig; onChange: (next: PublicSiteConfig) => void }) {
  const { getErrorMessage } = useAppTranslation();
  const pushToast = useToastStore((state) => state.pushToast);
  const [selectedId, setSelectedId] = useState(config.hero.banners[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [uploading, setUploading] = useState<string | null>(null);
  const [editorBanner, setEditorBanner] = useState<HeroBanner | null>(null);
  const [editorMode, setEditorMode] = useState<'create' | 'edit'>('edit');
  const [deleteTarget, setDeleteTarget] = useState<HeroBanner | null>(null);

  const banners = useMemo(() => config.hero.banners.slice().sort((a, b) => a.sortOrder - b.sortOrder), [config.hero.banners]);
  const filteredBanners = useMemo(() => {
    const query = search.trim().toLowerCase();
    return banners.filter((b) => !query || [b.name, b.title, b.eyebrow].some((v) => v?.toLowerCase().includes(query)));
  }, [banners, search]);
  const pagedBanners = paginateRows(filteredBanners, page, pageSize);

  const updateHero = (patch: Partial<PublicSiteConfig['hero']>) => onChange({ ...config, hero: { ...config.hero, ...patch } });
  const updateBanner = (id: string, patch: Partial<HeroBanner>) => updateHero({ banners: config.hero.banners.map((b) => (b.id === id ? { ...b, ...patch } : b)) });

  const saveBanner = (saved: HeroBanner) => {
    const nextList = editorMode === 'create'
      ? [...banners, saved]
      : banners.map((b) => (b.id === saved.id ? saved : b));
    updateHero({ banners: nextList.slice().sort((a, b) => a.sortOrder - b.sortOrder).map((b, i) => ({ ...b, sortOrder: i })) });
    setSelectedId(saved.id);
    setEditorBanner(null);
  };

  const moveBanner = (bannerId: string, dir: -1 | 1) => {
    const idx = banners.findIndex((b) => b.id === bannerId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= banners.length) return;
    const copy = [...banners];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    updateHero({ banners: copy.map((b, i) => ({ ...b, sortOrder: i })) });
  };

  const removeBanner = (id: string) => {
    const remaining = banners.filter((b) => b.id !== id).map((b, i) => ({ ...b, sortOrder: i }));
    updateHero({ banners: remaining });
    if (selectedId === id) setSelectedId(remaining[0]?.id ?? '');
  };

  const duplicateBanner = (banner: HeroBanner) => {
    const copy = { ...banner, id: makeId(), name: `${banner.name} copy`, enabled: false, sortOrder: banners.length };
    updateHero({ banners: [...banners, copy] });
    setSelectedId(copy.id);
    setEditorBanner(null);
  };

  const uploadMedia = async (bannerId: string, file: File, target: 'desktopImageUrl' | 'mobileImageUrl') => {
    setUploading(`${bannerId}:${target}`);
    try {
      const upload = await uploadMediaFile({ file, ownerType: 'site_hero', ownerId: PUBLIC_SITE_HERO_MEDIA_OWNER_ID, assetType: 'image' });
      pushToast({ variant: 'success', message: '360° media uploaded to R2. Save banner and publish site settings.' });
      return upload.cdnUrl;
    } catch (error) {
      pushToast({ variant: 'error', message: getErrorMessage(error) });
      return null;
    } finally {
      setUploading(null);
    }
  };

  const actionsFor = (banner: HeroBanner, idx: number): RowActionItem[] => [
    { label: 'Edit', icon: 'sliders', onClick: () => { setSelectedId(banner.id); setEditorMode('edit'); setEditorBanner(banner); } },
    { label: banner.enabled ? 'Unpublish' : 'Publish', icon: 'eye', variant: banner.enabled ? 'default' : 'success', onClick: () => updateBanner(banner.id, { enabled: !banner.enabled }) },
    { label: 'Move up', icon: 'chevronLeft', hidden: idx === 0, onClick: () => moveBanner(banner.id, -1) },
    { label: 'Move down', icon: 'chevronRight', hidden: idx === banners.length - 1, onClick: () => moveBanner(banner.id, 1) },
    { label: 'Duplicate', icon: 'plus', onClick: () => duplicateBanner(banner) },
    { label: 'Delete', icon: 'trash', variant: 'danger', onClick: () => setDeleteTarget(banner) },
  ];

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-text-primary">Hero Section</h2>
          <p className="mt-1 max-w-2xl text-xs text-text-muted">Manage 360° hero chapters, rotation speed, search bar visibility, and panorama hotspots.</p>
        </div>
        <button type="button" onClick={() => { setEditorMode('create'); setEditorBanner(newBanner(banners.length)); }} className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-bold text-white hover:bg-primary-hover">
          <AppIcon name="plus" size={14} /> Add banner
        </button>
      </div>

      <div className="grid gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary"><input type="checkbox" checked={config.hero.enabled} onChange={(e) => updateHero({ enabled: e.target.checked })} className="h-4 w-4 accent-primary" />Hero enabled</label>
        <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary"><input type="checkbox" checked={config.hero.autoRotate} onChange={(e) => updateHero({ autoRotate: e.target.checked })} className="h-4 w-4 accent-primary" />Auto rotate</label>
        <label className="text-xs font-semibold text-text-secondary">Rotation seconds<input type="number" min={3} max={60} value={config.hero.rotationIntervalSeconds} onChange={(e) => updateHero({ rotationIntervalSeconds: Math.min(60, Math.max(3, Number(e.target.value) || 8)) })} className={inputClass} /></label>
        <label className="text-xs font-semibold text-text-secondary">Overlay opacity<input type="number" min={0} max={0.9} step={0.05} value={config.hero.overlayOpacity} onChange={(e) => updateHero({ overlayOpacity: Math.min(0.9, Math.max(0, Number(e.target.value) || 0)) })} className={inputClass} /></label>
        <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary"><input type="checkbox" checked={config.hero.showControls} onChange={(e) => updateHero({ showControls: e.target.checked })} className="h-4 w-4 accent-primary" />Show controls</label>
        <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary"><input type="checkbox" checked={config.hero.showSearch} onChange={(e) => updateHero({ showSearch: e.target.checked })} className="h-4 w-4 accent-primary" />Show search</label>
      </div>

      <DataTableCard title="Hero banners" subtitle="Published banners are filtered by status and feature availability on the public site." searchPlaceholder="Search banner name or headline..." searchValue={search} onSearchChange={setSearch} onReset={() => setSearch('')} totalItems={filteredBanners.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}>
        <table className="w-full min-w-[850px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted"><tr><th className="px-4 py-3">Banner</th><th className="px-4 py-3">Image</th><th className="px-4 py-3">Feature</th><th className="px-4 py-3">Order</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-border">
            {pagedBanners.map((banner) => {
              const globalIdx = banners.findIndex((b) => b.id === banner.id);
              return (
              <tr key={banner.id} className={`hover:bg-elevated/40 ${selectedId === banner.id ? 'bg-primary/5' : ''}`}>
                <td className="px-4 py-3"><button type="button" onClick={() => { setSelectedId(banner.id); setEditorMode('edit'); setEditorBanner(banner); }} className="text-left"><p className="font-semibold text-text-primary hover:text-primary">{banner.name}</p><p className="text-[11px] text-text-muted">{banner.title}</p></button></td>
                <td className="px-4 py-3"><div className="flex items-center gap-2">{banner.desktopImageUrl ? <img src={banner.desktopImageUrl} alt="" className="h-10 w-16 rounded object-cover" /> : <span className="flex h-10 w-16 items-center justify-center rounded bg-elevated text-[10px] text-text-muted">No media</span>}<span className="max-w-[180px] truncate text-[11px] text-text-muted">{banner.desktopImageUrl || 'Upload required'}</span></div></td>
                <td className="px-4 py-3 text-text-secondary">{SITE_FEATURES.find((f) => f.key === banner.featureKey)?.label ?? 'Always available'}</td>
                <td className="px-4 py-3 tabular-nums text-text-secondary">{banner.sortOrder + 1}</td>
                <td className="px-4 py-3"><StatusBadge status={banner.enabled ? 'active' : 'suspended'} /></td>
                <td className="px-4 py-3"><BannerActions actions={actionsFor(banner, globalIdx)} /></td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </DataTableCard>

      <HeroBannerEditorDialog
        open={Boolean(editorBanner)}
        mode={editorMode}
        banner={editorBanner}
        uploadingKey={uploading}
        onClose={() => setEditorBanner(null)}
        onSave={saveBanner}
        onUploadFile={uploadMedia}
        onDuplicate={duplicateBanner}
        onDelete={setDeleteTarget}
        makeId={makeId}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete hero banner?"
        description={`This will remove “${deleteTarget?.name ?? ''}” from the pending site configuration. Publish changes only if you want this deletion to go live.`}
        confirmLabel="Delete banner"
        variant="danger"
        onConfirm={() => { if (deleteTarget) removeBanner(deleteTarget.id); setDeleteTarget(null); setEditorBanner(null); }}
      />
    </section>
  );
}
