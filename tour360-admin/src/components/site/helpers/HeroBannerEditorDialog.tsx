'use client';

import React from 'react';
import { SITE_FEATURES, type HeroBanner } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { HeroHotspotList } from './HeroHotspotList';

const inputClass =
  'mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-text-primary outline-none focus:border-primary';
const buttonClass =
  'inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-semibold text-text-secondary transition hover:border-primary hover:text-primary disabled:opacity-50';

interface HeroBannerEditorDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  banner: HeroBanner;
  uploadingKey: string | null;
  onClose: () => void;
  onUpdate: (patch: Partial<HeroBanner>) => void;
  onUpload: (file: File, target: 'desktopImageUrl' | 'mobileImageUrl') => void;
  onDuplicate: () => void;
  onDelete: () => void;
  makeId: () => string;
}

export function HeroBannerEditorDialog({
  open,
  mode,
  banner,
  uploadingKey,
  onClose,
  onUpdate,
  onUpload,
  onDuplicate,
  onDelete,
  makeId,
}: HeroBannerEditorDialogProps) {
  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      title={mode === 'create' ? 'Add hero banner' : `Edit ${banner.name}`}
      subtitle="Configure content, media, targeting, and publishing options."
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-bold text-text-secondary hover:bg-elevated"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white hover:bg-primary-hover"
          >
            Done editing
          </button>
        </>
      }
    >
      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Banner editor</p>
            <h3 className="mt-1 text-base font-bold text-text-primary">{banner.name}</h3>
          </div>
          <button type="button" onClick={onDelete} className={`${buttonClass} text-danger hover:border-danger`}>
            <AppIcon name="trash" size={14} /> Delete banner
          </button>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="text-xs font-semibold text-text-secondary">
            Internal name
            <input className={inputClass} value={banner.name} onChange={(e) => onUpdate({ name: e.target.value })} />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            Eyebrow
            <input className={inputClass} value={banner.eyebrow ?? ''} onChange={(e) => onUpdate({ eyebrow: e.target.value })} />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            Headline
            <input className={inputClass} value={banner.title} onChange={(e) => onUpdate({ title: e.target.value })} />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            Subtitle
            <input className={inputClass} value={banner.subtitle ?? ''} onChange={(e) => onUpdate({ subtitle: e.target.value })} />
          </label>
          <label className="text-xs font-semibold text-text-secondary md:col-span-2">
            Alt text
            <input className={inputClass} value={banner.altText} onChange={(e) => onUpdate({ altText: e.target.value })} />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            Required feature
            <select
              className={inputClass}
              value={banner.featureKey ?? ''}
              onChange={(e) => onUpdate({ featureKey: (e.target.value || undefined) as HeroBanner['featureKey'] })}
            >
              <option value="">Always available</option>
              {SITE_FEATURES.map((f) => (
                <option key={f.key} value={f.key}>{f.label}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            Sort order
            <input type="number" min={0} className={inputClass} value={banner.sortOrder} onChange={(e) => onUpdate({ sortOrder: Number(e.target.value) })} />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            Primary CTA label
            <input className={inputClass} value={banner.primaryCta?.label ?? ''} onChange={(e) => onUpdate({ primaryCta: e.target.value ? { label: e.target.value, href: banner.primaryCta?.href ?? '/' } : undefined })} />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            Primary CTA local URL
            <input className={inputClass} placeholder="/destinations" value={banner.primaryCta?.href ?? ''} onChange={(e) => onUpdate({ primaryCta: e.target.value ? { label: banner.primaryCta?.label ?? 'Explore now', href: e.target.value } : undefined })} />
          </label>
          <div className="rounded-lg border border-border p-3 md:col-span-2">
            <label className="text-xs font-semibold text-text-secondary">
              Desktop 360° panorama (equirectangular image)
              <input type="file" accept="image/*" disabled={uploadingKey !== null} onChange={(e) => { const f = e.target.files?.[0]; if (f) onUpload(f, 'desktopImageUrl'); }} className="mt-2 block w-full text-xs" />
            </label>
            {banner.desktopImageUrl && <img src={banner.desktopImageUrl} alt={banner.altText} className="mt-2 h-36 w-full rounded-lg object-cover" />}
            <p className="mt-2 truncate text-[11px] text-text-muted">{uploadingKey === `${banner.id}:desktopImageUrl` ? 'Uploading to Cloudflare R2…' : banner.desktopImageUrl || 'No 360° media uploaded yet'}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <label className="text-xs font-semibold text-text-secondary">
              Mobile panorama
              <input type="file" accept="image/*" disabled={uploadingKey !== null} onChange={(e) => { const f = e.target.files?.[0]; if (f) onUpload(f, 'mobileImageUrl'); }} className="mt-2 block w-full text-xs" />
            </label>
            <p className="mt-2 truncate text-[11px] text-text-muted">{uploadingKey === `${banner.id}:mobileImageUrl` ? 'Uploading…' : banner.mobileImageUrl || 'Uses desktop panorama'}</p>
          </div>
          <label className="text-xs font-semibold text-text-secondary">
            Default yaw
            <input type="number" min={-360} max={360} className={inputClass} value={banner.defaultYaw} onChange={(e) => onUpdate({ defaultYaw: Number(e.target.value) })} />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            Default pitch
            <input type="number" min={-90} max={90} className={inputClass} value={banner.defaultPitch} onChange={(e) => onUpdate({ defaultPitch: Number(e.target.value) })} />
          </label>
        </div>

        <HeroHotspotList
          hotspots={banner.hotspots}
          onChangeHotspots={(hotspots) => onUpdate({ hotspots })}
          makeId={makeId}
        />

        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border pt-4">
          <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary">
            <input type="checkbox" checked={banner.enabled} onChange={(e) => onUpdate({ enabled: e.target.checked })} className="h-4 w-4 accent-primary" />
            Published
          </label>
          <button type="button" onClick={onDuplicate} className={buttonClass}>
            <AppIcon name="plus" size={14} /> Duplicate banner
          </button>
        </div>
      </div>
    </ResponsiveDialog>
  );
}
