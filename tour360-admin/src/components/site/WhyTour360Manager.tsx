'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS, ICON_NAMES, type PublicSiteConfig, type WhyTour360Card } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { uploadMediaFile, WHY_TOUR360_MEDIA_OWNER_ID } from '@/lib/mediaUpload';
import { useToastStore } from '@/store/useToastStore';

const inputClass = 'mt-1 w-full rounded-xl border border-border bg-canvas px-3 py-2.5 text-sm text-text-primary outline-none focus:border-primary';

interface DestinationSource {
  id: string;
  slug: string;
  name: string;
  summary?: string | null;
  approvalStatus: string;
  country?: { name: string };
  state?: { name: string };
  city?: { name: string };
  media?: Array<{ assetType: string; cdnUrl: string }>;
}

interface PackageSource {
  id: string;
  title: string;
  slug: string;
  approvalStatus: string;
  experienceType: string;
  deliveryMode: string;
  durationMinutes: number;
  supportedLanguages?: string[];
  baseCurrency?: string;
  destinationId: string;
  destination?: { id: string; name: string; slug: string };
  media?: Array<{ assetType: string; cdnUrl: string }>;
}

function makeCard(): WhyTour360Card {
  return {
    id: `why-${crypto.randomUUID().slice(0, 8)}`,
    eyebrow: '', title: '', description: '', imageUrl: '', altText: '', icon: 'sparkles',
    ctaLabel: '', ctaHref: '/destinations', enabled: true, sortOrder: 0,
  };
}

export function WhyTour360Manager({ config, onChange }: { config: PublicSiteConfig; onChange: (next: PublicSiteConfig) => void }) {
  const { getErrorMessage } = useAppTranslation();
  const pushToast = useToastStore((state) => state.pushToast);
  const [draft, setDraft] = useState<WhyTour360Card | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WhyTour360Card | null>(null);
  const [uploading, setUploading] = useState(false);
  const { data: destinationSources = [], isError: destinationSourceError } = useQuery({
    queryKey: ['public', 'why-tour360', 'published-destinations'],
    queryFn: async () => (await apiClient.get<DestinationSource[]>(ENDPOINTS.DISCOVERY.DESTINATIONS, { skipAuth: true })).data,
  });
  const { data: packageSources = [], isError: packageSourceError } = useQuery({
    queryKey: ['public', 'why-tour360', 'published-packages'],
    queryFn: async () => (await apiClient.get<PackageSource[]>(ENDPOINTS.DISCOVERY.TOURS, { skipAuth: true })).data,
  });
  const realBiharDestinations = destinationSources.filter((destination) =>
    destination.approvalStatus === 'published' &&
    destination.country?.name.toLowerCase() === 'india' &&
    destination.state?.name.toLowerCase() === 'bihar',
  );
  const biharDestinationIds = new Set(realBiharDestinations.map((destination) => destination.id));
  const realBiharPackages = packageSources.filter((pkg) => pkg.approvalStatus === 'published' && biharDestinationIds.has(pkg.destinationId));
  const cards = useMemo(() => config.whyTour360.cards.slice().sort((a, b) => a.sortOrder - b.sortOrder), [config.whyTour360.cards]);

  const updateWhy = (patch: Partial<PublicSiteConfig['whyTour360']>) => onChange({ ...config, whyTour360: { ...config.whyTour360, ...patch } });
  const startCreate = () => { const card = makeCard(); card.sortOrder = cards.length; setDraft(card); setIsNew(true); };
  const saveDraft = () => {
    if (!draft?.title.trim()) return;
    updateWhy({ cards: isNew ? [...config.whyTour360.cards, draft] : config.whyTour360.cards.map((card) => card.id === draft.id ? draft : card) });
    setDraft(null);
  };
  const uploadImage = async (file?: File) => {
    if (!draft || !file) return;
    setUploading(true);
    try {
      const upload = await uploadMediaFile({
        file,
        ownerType: 'site_why_tour360',
        ownerId: WHY_TOUR360_MEDIA_OWNER_ID,
        assetType: 'image',
      });
      setDraft((current) => current ? { ...current, imageUrl: upload.cdnUrl, altText: current.altText || file.name.replace(/\.[^.]+$/, '') } : current);
      pushToast({ variant: 'success', message: 'Section image uploaded to R2. Publish site settings to apply it.' });
    } catch (error) { pushToast({ variant: 'error', message: getErrorMessage(error) }); }
    finally { setUploading(false); }
  };
  const closeDraft = () => { setDraft(null); setIsNew(false); };

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><h2 className="text-xl font-extrabold tracking-tight text-text-primary">Why Tour360</h2><p className="mt-1 max-w-2xl text-sm text-text-muted">Manage the public section heading and each feature card. New cards are active in the draft; publish site settings to make them visible to visitors.</p></div>
        <button type="button" onClick={startCreate} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white hover:bg-primary-hover"><AppIcon name="plus" size={15} /> Add card</button>
      </header>

      <div className="grid gap-4 rounded-2xl border border-border bg-surface p-5 md:grid-cols-2">
        <label className="flex items-center justify-between gap-3 text-sm font-semibold text-text-primary">Section visible to visitors<input type="checkbox" checked={config.whyTour360.enabled} onChange={(event) => updateWhy({ enabled: event.target.checked })} className="h-4 w-4 accent-primary" /></label>
        <label className="text-xs font-bold text-text-secondary">Section heading<input className={inputClass} maxLength={100} value={config.whyTour360.heading} onChange={(event) => updateWhy({ heading: event.target.value })} /></label>
        <label className="text-xs font-bold text-text-secondary md:col-span-2">Section subtitle<textarea className={inputClass} maxLength={300} rows={2} value={config.whyTour360.subtitle} onChange={(event) => updateWhy({ subtitle: event.target.value })} /></label>
      </div>

      {(destinationSourceError || packageSourceError) && <p role="status" className="rounded-xl border border-warning/30 bg-warning-bg px-4 py-3 text-xs text-warning">Could not load live destination/package choices. You can still enter card content manually; check the public discovery API if this persists.</p>}

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full min-w-[800px] text-left text-sm"><thead className="bg-elevated/60 text-[10px] font-extrabold uppercase tracking-wider text-text-muted"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Card</th><th className="px-4 py-3">Media</th><th className="px-4 py-3">Feature gate</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-border/70">{cards.map((card) => <tr key={card.id} className="hover:bg-primary/[0.025]"><td className="px-4 py-3 font-mono text-xs">{card.sortOrder + 1}</td><td className="px-4 py-3"><p className="font-bold text-text-primary">{card.title || 'Untitled card'}</p><p className="mt-0.5 text-xs text-text-muted">{card.eyebrow || card.description || 'No supporting copy'}</p></td><td className="px-4 py-3 text-xs text-text-muted">{card.imageUrl ? 'R2 media attached' : 'No image'}</td><td className="px-4 py-3 text-xs text-text-secondary">{card.featureKey ?? 'Always'}</td><td className="px-4 py-3"><StatusBadge status={card.enabled ? 'active' : 'suspended'} /></td><td className="px-4 py-3"><div className="flex justify-end gap-1.5"><button type="button" title="Edit card" aria-label="Edit card" onClick={() => { setDraft({ ...card }); setIsNew(false); }} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-text-secondary hover:border-primary hover:text-primary"><AppIcon name="edit" size={14} /></button><button type="button" title={card.enabled ? 'Deactivate card' : 'Activate card'} aria-label={card.enabled ? 'Deactivate card' : 'Activate card'} onClick={() => updateWhy({ cards: config.whyTour360.cards.map((item) => item.id === card.id ? { ...item, enabled: !item.enabled } : item) })} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-text-secondary hover:border-primary hover:text-primary"><AppIcon name='eye' size={14} /></button><button type="button" title="Delete card" aria-label="Delete card" onClick={() => setDeleteTarget(card)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-danger hover:border-danger"><AppIcon name="trash" size={14} /></button></div></td></tr>)}
          {cards.length === 0 && <tr><td colSpan={6} className="px-5 py-12 text-center text-sm text-text-muted">No Why Tour360 cards configured. Add real, approved content to publish this section.</td></tr>}</tbody>
        </table>
      </div>

      <ResponsiveDialog open={Boolean(draft)} onClose={closeDraft} title={isNew ? 'Add Why Tour360 card' : `Edit ${draft?.title || 'feature card'}`} subtitle="Edit the card content, R2 image, destination action, and visibility." size="lg" footer={<><button type="button" onClick={closeDraft} className="rounded-xl border border-border px-4 py-2.5 text-xs font-bold text-text-secondary">Cancel</button><button type="button" onClick={saveDraft} disabled={!draft?.title.trim() || uploading} className="rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">Save card</button></>}>
        {draft && <div className="grid gap-4 p-1 md:grid-cols-2">
          <label className="text-xs font-bold text-text-secondary md:col-span-2">Prefill from a published Bihar destination<select className={inputClass} defaultValue="" onChange={(event) => { const destination = realBiharDestinations.find((item) => item.id === event.target.value); if (!destination) return; const image = destination.media?.find((asset) => asset.assetType === 'image')?.cdnUrl ?? ''; setDraft((current) => current ? { ...current, eyebrow: [destination.city?.name, destination.state?.name].filter(Boolean).join(' · '), title: destination.name, description: (destination.summary ?? '').slice(0, 400), imageUrl: image, altText: image ? destination.name : '', icon: 'mapPin', ctaLabel: 'Explore destination', ctaHref: `/destinations/${destination.slug}`, featureKey: 'destinationDiscovery' } : current); }}><option value="">Choose a real published place…</option>{realBiharDestinations.map((destination) => <option key={destination.id} value={destination.id}>{destination.name} · {destination.city?.name ?? destination.state?.name}</option>)}</select><span className="mt-1 block font-normal text-text-muted">Prefills from existing live Nalanda/Rajgir-circuit records; it does not create a destination or invent media.</span></label>
          <label className="text-xs font-bold text-text-secondary md:col-span-2">Or prefill from a published Bihar tour package<select className={inputClass} defaultValue="" onChange={(event) => { const pkg = realBiharPackages.find((item) => item.id === event.target.value); if (!pkg) return; const image = pkg.media?.find((asset) => ['panorama', 'image'].includes(asset.assetType))?.cdnUrl ?? ''; const destination = destinationSources.find((item) => item.id === pkg.destinationId); const facts = [pkg.durationMinutes ? `${pkg.durationMinutes} minutes` : '', pkg.deliveryMode, pkg.experienceType, pkg.supportedLanguages?.length ? `Languages: ${pkg.supportedLanguages.join(', ').toUpperCase()}` : ''].filter(Boolean).join(' · '); setDraft((current) => current ? { ...current, eyebrow: destination?.name ?? '', title: pkg.title, description: facts, imageUrl: image, altText: image ? pkg.title : '', icon: pkg.experienceType.includes('360') || pkg.experienceType === 'three_sixty' ? 'video360' : 'compass', ctaLabel: 'View package', ctaHref: `/bookings/new?packageId=${pkg.id}&destination=${encodeURIComponent(pkg.destination?.slug ?? '')}`, featureKey: 'tourBookings' } : current); }}><option value="">Choose a real published tour package…</option>{realBiharPackages.map((pkg) => <option key={pkg.id} value={pkg.id}>{pkg.title} · {pkg.destination?.name ?? 'Bihar'}</option>)}</select><span className="mt-1 block font-normal text-text-muted">Package facts and media are copied from published records. No sample price, duration, schedule, or media is added.</span></label>
          <label className="text-xs font-bold text-text-secondary">Eyebrow<input className={inputClass} maxLength={80} value={draft.eyebrow} onChange={(e) => setDraft({ ...draft, eyebrow: e.target.value })} /></label>
          <label className="text-xs font-bold text-text-secondary">Card title *<input className={inputClass} maxLength={120} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
          <label className="text-xs font-bold text-text-secondary md:col-span-2">Description<textarea className={inputClass} rows={3} maxLength={400} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></label>
          <div className="space-y-2 md:col-span-2"><label className="block text-xs font-bold text-text-secondary">Card image (Cloudflare R2)<input type="file" accept="image/*" disabled={uploading} onChange={(e) => { void uploadImage(e.target.files?.[0]); e.currentTarget.value = ''; }} className={`${inputClass} file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-primary`} /></label>{uploading && <p className="text-xs text-primary">Uploading to R2…</p>}{draft.imageUrl && <div className="flex items-center gap-3 rounded-xl border border-border p-2"><img src={draft.imageUrl} alt={draft.altText || 'Card media preview'} className="h-16 w-24 rounded-lg object-cover" /><span className="min-w-0 flex-1 truncate text-xs text-text-muted">{draft.imageUrl}</span><button type="button" onClick={() => setDraft({ ...draft, imageUrl: '', altText: '' })} className="text-xs font-bold text-danger">Remove</button></div>}</div>
          <label className="text-xs font-bold text-text-secondary">Image alt text<input className={inputClass} maxLength={180} value={draft.altText} onChange={(e) => setDraft({ ...draft, altText: e.target.value })} /></label>
          <label className="text-xs font-bold text-text-secondary">Icon<select className={inputClass} value={draft.icon} onChange={(e) => setDraft({ ...draft, icon: e.target.value as WhyTour360Card['icon'] })}>{ICON_NAMES.map((icon) => <option key={icon} value={icon}>{icon}</option>)}</select></label>
          <label className="text-xs font-bold text-text-secondary">Action label<input className={inputClass} maxLength={50} value={draft.ctaLabel} onChange={(e) => setDraft({ ...draft, ctaLabel: e.target.value })} placeholder="Optional" /></label>
          <label className="text-xs font-bold text-text-secondary">Action URL (local)<input className={inputClass} maxLength={240} value={draft.ctaHref} onChange={(e) => setDraft({ ...draft, ctaHref: e.target.value })} /></label>
          <label className="text-xs font-bold text-text-secondary">Show when feature is enabled<select className={inputClass} value={draft.featureKey ?? ''} onChange={(e) => setDraft({ ...draft, featureKey: (e.target.value || undefined) as WhyTour360Card['featureKey'] })}><option value="">No feature gate</option>{Object.entries(config.features).map(([key]) => <option key={key} value={key}>{key}</option>)}</select></label>
          <label className="text-xs font-bold text-text-secondary">Display order<input type="number" min={1} max={12} className={inputClass} value={draft.sortOrder + 1} onChange={(e) => setDraft({ ...draft, sortOrder: Math.max(0, Number(e.target.value) - 1) })} /></label>
          <label className="flex items-center gap-3 text-sm font-semibold text-text-primary md:col-span-2"><input type="checkbox" checked={draft.enabled} onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })} className="h-4 w-4 accent-primary" />Active on the public site</label>
        </div>}
      </ResponsiveDialog>
      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Delete Why Tour360 card?" description={`Remove “${deleteTarget?.title ?? ''}” from the pending configuration? Publish changes to apply.`} confirmLabel="Delete card" variant="danger" onConfirm={() => { if (deleteTarget) updateWhy({ cards: config.whyTour360.cards.filter((card) => card.id !== deleteTarget.id) }); setDeleteTarget(null); }} />
    </section>
  );
}
