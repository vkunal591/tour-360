'use client';

import React, { useEffect, useState } from 'react';
import { SITE_FEATURES, type HeroBanner } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { HeroBannerMediaFields } from './HeroBannerMediaFields';
import { HeroHotspotList } from './HeroHotspotList';

const inputClass =
  'mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-text-primary outline-none focus:border-primary';
const buttonClass =
  'inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-semibold text-text-secondary transition hover:border-primary hover:text-primary disabled:opacity-50';

const isLocalPath = (href: string) =>
  href.trim().startsWith('/') && !href.trim().startsWith('//') && !href.includes('\\');

interface HeroBannerEditorDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  banner: HeroBanner | null;
  uploadingKey: string | null;
  onClose: () => void;
  onSave: (next: HeroBanner) => void;
  onUploadFile: (bannerId: string, file: File, target: 'desktopImageUrl' | 'mobileImageUrl') => Promise<string | null>;
  onDuplicate: (banner: HeroBanner) => void;
  onDelete: (banner: HeroBanner) => void;
  makeId: () => string;
}

export function HeroBannerEditorDialog({
  open, mode, banner, uploadingKey, onClose, onSave, onUploadFile, onDuplicate, onDelete, makeId,
}: HeroBannerEditorDialogProps) {
  const [draft, setDraft] = useState<HeroBanner | null>(banner);

  useEffect(() => {
    if (open && banner) setDraft({ ...banner, hotspots: banner.hotspots.map((h) => ({ ...h })) });
    else if (!open) setDraft(null);
  }, [open, banner]);

  if (!draft) return null;

  const update = (patch: Partial<HeroBanner>) => setDraft((cur) => (cur ? { ...cur, ...patch } : cur));

  const invalidPrimaryCta = Boolean(draft.primaryCta && (!draft.primaryCta.label.trim() || !isLocalPath(draft.primaryCta.href)));
  const invalidSecondaryCta = Boolean(draft.secondaryCta && (!draft.secondaryCta.label.trim() || !isLocalPath(draft.secondaryCta.href)));
  const invalidHotspot = draft.hotspots.some((h) => !h.title.trim() || (h.cta ? !h.cta.label.trim() || !isLocalPath(h.cta.href) : false));
  const missingCore = !draft.name.trim() || !draft.title.trim() || !draft.desktopImageUrl.trim() || !draft.altText.trim();
  const invalidBanner = missingCore || invalidPrimaryCta || invalidSecondaryCta || invalidHotspot;

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      closeDisabled={uploadingKey !== null}
      title={mode === 'create' ? 'Add hero banner' : `Edit ${draft.name || 'hero banner'}`}
      subtitle="Draft edits are validated before applying; click Cancel to discard."
      size="xl"
      footer={
        <>
          <button type="button" disabled={uploadingKey !== null} onClick={onClose} className="rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-bold text-text-secondary hover:bg-elevated disabled:opacity-50">Cancel</button>
          <button type="button" disabled={invalidBanner || uploadingKey !== null} onClick={() => onSave(draft)} className="rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50">
            {mode === 'create' ? 'Create Banner' : 'Save Banner'}
          </button>
        </>
      }
    >
      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Banner editor</p>
            <h3 className="mt-1 text-base font-bold text-text-primary">{draft.name || 'Untitled banner'}</h3>
          </div>
          {mode === 'edit' && (
            <button type="button" onClick={() => onDelete(draft)} className={`${buttonClass} text-danger hover:border-danger`}>
              <AppIcon name="trash" size={14} /> Delete banner
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="text-xs font-semibold text-text-secondary">Internal name *<input className={inputClass} value={draft.name} onChange={(e) => update({ name: e.target.value })} /></label>
          <label className="text-xs font-semibold text-text-secondary">Eyebrow<input className={inputClass} value={draft.eyebrow ?? ''} onChange={(e) => update({ eyebrow: e.target.value })} /></label>
          <label className="text-xs font-semibold text-text-secondary">Headline *<input className={inputClass} value={draft.title} onChange={(e) => update({ title: e.target.value })} /></label>
          <label className="text-xs font-semibold text-text-secondary">Subtitle<input className={inputClass} value={draft.subtitle ?? ''} onChange={(e) => update({ subtitle: e.target.value })} /></label>
          <label className="text-xs font-semibold text-text-secondary md:col-span-2">Alt text *<input className={inputClass} value={draft.altText} onChange={(e) => update({ altText: e.target.value })} /></label>
          <label className="text-xs font-semibold text-text-secondary">
            Required feature
            <select className={inputClass} value={draft.featureKey ?? ''} onChange={(e) => update({ featureKey: (e.target.value || undefined) as HeroBanner['featureKey'] })}>
              <option value="">Always available</option>
              {SITE_FEATURES.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-text-secondary">Sort order<input type="number" min={0} className={inputClass} value={draft.sortOrder} onChange={(e) => update({ sortOrder: Math.max(0, Number(e.target.value) || 0) })} /></label>
          <label className="text-xs font-semibold text-text-secondary">Primary CTA label<input className={inputClass} value={draft.primaryCta?.label ?? ''} onChange={(e) => update({ primaryCta: e.target.value ? { label: e.target.value, href: draft.primaryCta?.href ?? '/' } : draft.primaryCta?.href ? { label: '', href: draft.primaryCta.href } : undefined })} /></label>
          <label className="text-xs font-semibold text-text-secondary">Primary CTA local URL<input className={inputClass} placeholder="/destinations" value={draft.primaryCta?.href ?? ''} onChange={(e) => update({ primaryCta: e.target.value ? { label: draft.primaryCta?.label ?? 'Explore now', href: e.target.value } : undefined })} /></label>
          <label className="text-xs font-semibold text-text-secondary">Secondary CTA label<input className={inputClass} value={draft.secondaryCta?.label ?? ''} onChange={(e) => update({ secondaryCta: e.target.value ? { label: e.target.value, href: draft.secondaryCta?.href ?? '/' } : draft.secondaryCta?.href ? { label: '', href: draft.secondaryCta.href } : undefined })} /></label>
          <label className="text-xs font-semibold text-text-secondary">Secondary CTA local URL<input className={inputClass} placeholder="/marketplace" value={draft.secondaryCta?.href ?? ''} onChange={(e) => update({ secondaryCta: e.target.value ? { label: draft.secondaryCta?.label ?? 'Learn more', href: e.target.value } : undefined })} /></label>
          <HeroBannerMediaFields draft={draft} uploadingKey={uploadingKey} onUpdate={update} onUploadFile={onUploadFile} />
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-text-secondary">Default yaw<input type="number" min={-360} max={360} className={inputClass} value={draft.defaultYaw} onChange={(e) => update({ defaultYaw: Number(e.target.value) || 0 })} /></label>
            <label className="text-xs font-semibold text-text-secondary">Default pitch<input type="number" min={-90} max={90} className={inputClass} value={draft.defaultPitch} onChange={(e) => update({ defaultPitch: Number(e.target.value) || 0 })} /></label>
          </div>
        </div>

        <HeroHotspotList hotspots={draft.hotspots} onChangeHotspots={(hotspots) => update({ hotspots })} makeId={makeId} />

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary"><input type="checkbox" checked={draft.enabled} onChange={(e) => update({ enabled: e.target.checked })} className="h-4 w-4 accent-primary" />Published</label>
            {mode === 'edit' && (
              <button type="button" onClick={() => onDuplicate(draft)} className={buttonClass}><AppIcon name="plus" size={14} /> Duplicate banner</button>
            )}
          </div>
          {invalidBanner && <p className="text-[11px] font-semibold text-danger">Name, headline, desktop image, alt text, hotspot titles, and local / CTA URLs are required.</p>}
        </div>
      </div>
    </ResponsiveDialog>
  );
}
