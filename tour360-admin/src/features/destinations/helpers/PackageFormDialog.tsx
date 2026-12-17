'use client';

import React from 'react';
import { CURRENCIES, CurrencyCode, SUPPORTED_CURRENCY_CODES, toMinorUnits } from '@tour360/shared-contracts';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import type { DestRow, MediaRow, PackageFormState } from '../destinations.model';
import { MediaUploadField } from './MediaUploadField';

interface PackageFormDialogProps {
  open: boolean;
  editingId: string | null;
  form: PackageFormState;
  destinations: DestRow[];
  savedMedia?: MediaRow[];
  files: File[];
  uploadState: { current: number; total: number } | null;
  isSaving: boolean;
  onClose: () => void;
  onChange: (next: PackageFormState) => void;
  onFilesChange: (files: File[]) => void;
  onSave: () => void;
}

export function PackageFormDialog({
  open,
  editingId,
  form,
  destinations,
  savedMedia,
  files,
  uploadState,
  isSaving,
  onClose,
  onChange,
  onFilesChange,
  onSave,
}: PackageFormDialogProps) {
  const minorDigits = CURRENCIES[form.baseCurrency as CurrencyCode]?.minorUnitDigits ?? 2;
  const divisor = Math.pow(10, minorDigits);
  const update = (patch: Partial<PackageFormState>) => onChange({ ...form, ...patch });
  const invalidSubmit =
    !form.title.trim() ||
    !form.destinationId ||
    form.basePriceMinor <= 0 ||
    Number(form.duration) < 1 ||
    Number(form.minParticipants) < 1 ||
    Number(form.maxParticipants) < 1 ||
    Number(form.minParticipants) > Number(form.maxParticipants) ||
    !form.languages.trim() ||
    form.bookingModes.length === 0 ||
    isSaving ||
    Boolean(uploadState);

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      closeDisabled={isSaving || Boolean(uploadState)}
      title={editingId ? 'Edit tour package' : 'Add tour package'}
      size="lg"
      footer={
        <button
          type="button"
          disabled={invalidSubmit}
          onClick={onSave}
          className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          {uploadState
            ? `Uploading ${uploadState.current}/${uploadState.total}…`
            : 'Save package as draft'}
        </button>
      }
    >
      <div className="space-y-3 text-xs">
        <div>
          <label className="font-semibold text-text-secondary">Destination</label>
          <select
            value={form.destinationId || destinations[0]?.id || ''}
            onChange={(e) => update({ destinationId: e.target.value })}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
          >
            {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div>
          <label className="font-semibold text-text-secondary">Package Title</label>
          <input value={form.title} onChange={(e) => update({ title: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="font-semibold text-text-secondary">Experience</label>
            <select value={form.experienceType} onChange={(e) => update({ experienceType: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm">
              <option value="360">360° Live</option><option value="vr_webxr">WebXR VR</option><option value="2d_normal">2D Guided</option><option value="historical_interactive">Historical interactive</option>
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Delivery</label>
            <select value={form.deliveryMode} onChange={(e) => update({ deliveryMode: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm">
              <option value="live">Live hosted</option><option value="pre_recorded">Pre-recorded</option><option value="hybrid">Hybrid</option>
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Price ({form.baseCurrency})</label>
            <input type="number" min="0" step={minorDigits === 0 ? '1' : '0.01'} value={form.basePriceMinor / divisor} onChange={(e) => update({ basePriceMinor: toMinorUnits(e.target.value, (form.baseCurrency as CurrencyCode) || 'INR') })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Currency</label>
            <select value={form.baseCurrency} onChange={(e) => update({ baseCurrency: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm">
              {SUPPORTED_CURRENCY_CODES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <fieldset className="rounded-lg border border-border p-3">
          <legend className="px-1 font-semibold text-text-secondary">Booking modes</legend>
          <div className="flex flex-wrap gap-4 text-xs">
            {['public', 'private', 'family'].map((mode) => (
              <label key={mode} className="inline-flex items-center gap-2 capitalize">
                <input
                  type="checkbox"
                  checked={form.bookingModes.includes(mode)}
                  onChange={(e) =>
                    update({
                      bookingModes: e.target.checked
                        ? [...form.bookingModes, mode]
                        : form.bookingModes.filter((item) => item !== mode),
                    })
                  }
                />
                {mode}
              </label>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-text-muted">Select only modes this package can actually fulfil.</p>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <label className="font-semibold text-text-secondary">Duration (minutes)<input type="number" min="1" required value={form.duration} onChange={(e) => update({ duration: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></label>
          <label className="font-semibold text-text-secondary">Languages (comma separated)<input value={form.languages} onChange={(e) => update({ languages: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></label>
          <label className="font-semibold text-text-secondary">Minimum guests<input type="number" min="1" required value={form.minParticipants} onChange={(e) => update({ minParticipants: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></label>
          <label className="font-semibold text-text-secondary">Maximum guests<input type="number" min="1" required value={form.maxParticipants} onChange={(e) => update({ maxParticipants: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="font-semibold text-text-secondary">Pricing model<select value={form.pricingModel} onChange={(e) => update({ pricingModel: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"><option value="per_person">Per person</option><option value="per_group">Per group</option><option value="fixed_package">Flat fee</option></select></label>
          <label className="font-semibold text-text-secondary">Regional price overrides <span className="font-normal text-text-muted">(optional JSON)</span><textarea rows={3} value={form.regionalPrices} onChange={(e) => update({ regionalPrices: e.target.value })} placeholder="Leave empty to use the base price" className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-xs font-normal" /></label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="font-semibold text-text-secondary">Included <span className="font-normal text-text-muted">(one per line)</span><textarea rows={3} value={form.inclusions} onChange={(e) => update({ inclusions: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm font-normal" /></label>
          <label className="font-semibold text-text-secondary">Not included <span className="font-normal text-text-muted">(one per line)</span><textarea rows={3} value={form.exclusions} onChange={(e) => update({ exclusions: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm font-normal" /></label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="font-semibold text-text-secondary">Free cancellation cutoff (hours, optional)<input type="number" min="0" value={form.cancelHours} onChange={(e) => update({ cancelHours: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></label>
          <label className="font-semibold text-text-secondary">Cancellation policy note<textarea rows={2} value={form.cancelNote} onChange={(e) => update({ cancelNote: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></label>
        </div>
        <MediaUploadField assets={savedMedia} files={files} onFilesChange={onFilesChange} uploading={Boolean(uploadState)} />
      </div>
    </ResponsiveDialog>
  );
}
