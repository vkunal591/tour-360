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
    return banners.filter(
      (b) => !query || [b.name, b.title, b.eyebrow].some((v) => v?.toLowerCase().includes(query)),
    );
  }, [banners, search]);
  const pagedBanners = paginateRows(filteredBanners, page, pageSize);
  const selectedBanner = config.hero.banners.find((b) => b.id === selectedId) ?? banners[0];

  const updateHero = (patch: Partial<PublicSiteConfig['hero']>) =>
    onChange({ ...config, hero: { ...config.hero, ...patch } });

  const updateBanner = (id: string, patch: Partial<HeroBanner>) =>
    updateHero({ banners: config.hero.banners.map((b) => (b.id === id ? { ...b, ...patch } : b)) });

  const addBanner = () => {
    const banner = newBanner(config.hero.banners.length);
    updateHero({ banners: [...config.hero.banners, banner] });
    setSelectedId(banner.id);
    setEditorMode('create');
    setEditorOpen(true);
  };

  const removeBanner = (id: string) => {
    const remaining = config.hero.banners.filter((b) => b.id !== id);
    updateHero({ banners: remaining });
    if (selectedId === id) setSelectedId(remaining[0]?.id ?? '');
  };

  const duplicateBanner = (banner: HeroBanner) => {
    const copy = { ...banner, id: makeId(), name: `${banner.name} copy`, enabled: false, sortOrder: config.hero.banners.length };
    updateHero({ banners: [...config.hero.banners, copy] });
    setSelectedId(copy.id);
  };

  const uploadMedia = async (banner: HeroBanner, file: File, target: 'desktopImageUrl' | 'mobileImageUrl') => {
    setUploading(`${banner.id}:${target}`);
    try {
      const upload = await uploadMediaFile({ file, ownerType: 'site_hero', ownerId: PUBLIC_SITE_HERO_MEDIA_OWNER_ID, assetType: 'image' });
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
        <button type="button" onClick={addBanner} className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-bold text-white hover:bg-primary-hover">
          <AppIcon name="plus" size={14} /> Add banner
        </button>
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
            {pagedBanners.map((banner) => (
              <tr key={banner.id} className={`hover:bg-elevated/40 ${selectedId === banner.id ? 'bg-primary/5' : ''}`}>
                <td className="px-4 py-3"><button type="button" onClick={() => { setSelectedId(banner.id); setEditorMode('edit'); setEditorOpen(true); }} className="text-left"><p className="font-semibold text-text-primary hover:text-primary">{banner.name}</p><p className="text-[11px] text-text-muted">{banner.title}</p></button></td>
                <td className="px-4 py-3"><div className="flex items-center gap-2">{banner.desktopImageUrl ? <img src={banner.desktopImageUrl} alt="" className="h-10 w-16 rounded object-cover" /> : <span className="flex h-10 w-16 items-center justify-center rounded bg-elevated text-[10px] text-text-muted">No media</span>}<span className="max-w-[180px] truncate text-[11px] text-text-muted">{banner.desktopImageUrl || 'Upload required'}</span></div></td>
                <td className="px-4 py-3 text-text-secondary">{SITE_FEATURES.find((f) => f.key === banner.featureKey)?.label ?? 'Always available'}</td>
                <td className="px-4 py-3 tabular-nums text-text-secondary">{banner.sortOrder + 1}</td>
                <td className="px-4 py-3"><StatusBadge status={banner.enabled ? 'active' : 'suspended'} /></td>
                <td className="px-4 py-3"><BannerActions actions={actionsFor(banner)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTableCard>

      {selectedBanner ? (
        <HeroBannerEditorDialog
          open={editorOpen}
          mode={editorMode}
          banner={selectedBanner}
          uploadingKey={uploading}
          onClose={() => setEditorOpen(false)}
          onUpdate={(patch) => updateBanner(selectedBanner.id, patch)}
          onUpload={(file, target) => void uploadMedia(selectedBanner, file, target)}
          onDuplicate={() => duplicateBanner(selectedBanner)}
          onDelete={() => setDeleteTarget(selectedBanner)}
          makeId={makeId}
        />
      ) : (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-text-muted">Add a banner to begin.</div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete hero banner?"
        description={`This will remove “${deleteTarget?.name ?? ''}” from the pending site configuration. Publish changes only if you want this deletion to go live.`}
        confirmLabel="Delete banner"
        variant="danger"
        onConfirm={() => { if (deleteTarget) removeBanner(deleteTarget.id); setDeleteTarget(null); setEditorOpen(false); }}
      />
    </section>
  );
}
