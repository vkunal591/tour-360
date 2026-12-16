'use client';

import React from 'react';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import type { DestinationFormState, GeoNode, MediaRow } from '../destinations.model';
import { MediaUploadField } from './MediaUploadField';

interface DestinationFormDialogProps {
  open: boolean;
  editingId: string | null;
  form: DestinationFormState;
  geoNodes: GeoNode[];
  savedMedia?: MediaRow[];
  files: File[];
  uploadState: { current: number; total: number } | null;
  isSaving: boolean;
  onClose: () => void;
  onChange: (next: DestinationFormState) => void;
  onFilesChange: (files: File[]) => void;
  onSave: () => void;
}

const EXPERIENCES: Array<[string, string]> = [
  ['2d_normal', '2D Guided'],
  ['360', 'Live 360°'],
  ['vr_webxr', 'WebXR VR'],
  ['historical_interactive', 'Historical'],
];

export function DestinationFormDialog({
  open,
  editingId,
  form,
  geoNodes,
  savedMedia,
  files,
  uploadState,
  isSaving,
  onClose,
  onChange,
  onFilesChange,
  onSave,
}: DestinationFormDialogProps) {
  const countries = geoNodes.filter((n) => n.nodeType === 'country');
  const states = geoNodes.filter((n) => n.nodeType === 'state' && n.parentId === form.countryId);
  const cities = geoNodes.filter((n) => n.nodeType === 'city' && n.parentId === form.stateId);
  const update = (patch: Partial<DestinationFormState>) => onChange({ ...form, ...patch });

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      title={editingId ? 'Edit destination' : 'Add destination'}
      size="lg"
      footer={
        <button
          type="button"
          disabled={
            !form.name.trim() ||
            !form.countryId ||
            !form.stateId ||
            !form.cityId ||
            !form.categories.length ||
            isSaving ||
            Boolean(uploadState)
          }
          onClick={onSave}
          className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          {uploadState
            ? `Uploading ${uploadState.current}/${uploadState.total}…`
            : 'Save destination'}
        </button>
      }
    >
      <div className="grid gap-4 text-xs sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="font-semibold text-text-secondary">Destination Name</label>
          <input
            value={form.name}
            onChange={(e) => update({ name: e.target.value })}
            placeholder="Historic temple, coastal sanctuary..."
            className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="font-semibold text-text-secondary">Country</label>
          <select
            value={form.countryId}
            onChange={(e) => {
              const country = countries.find((n) => n.id === e.target.value);
              update({ countryId: e.target.value, stateId: '', cityId: '', timezone: country?.defaultTimezone ?? 'UTC' });
            }}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
          >
            <option value="">Select Country...</option>
            {countries.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div>
          <label className="font-semibold text-text-secondary">State / Region</label>
          <select
            value={form.stateId}
            disabled={!form.countryId}
            onChange={(e) => {
              const state = states.find((n) => n.id === e.target.value);
              update({ stateId: e.target.value, cityId: '', ...(state?.defaultTimezone ? { timezone: state.defaultTimezone } : {}) });
            }}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
          >
            <option value="">Select State / Region...</option>
            {states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        <div>
          <label className="font-semibold text-text-secondary">City</label>
          <select
            value={form.cityId}
            disabled={!form.stateId}
            onChange={(e) => {
              const city = cities.find((n) => n.id === e.target.value);
              update({ cityId: e.target.value, ...(city?.defaultTimezone ? { timezone: city.defaultTimezone } : {}) });
            }}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
          >
            <option value="">Select City...</option>
            {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <label className="font-semibold text-text-secondary">
          Timezone
          <input value={form.timezone} onChange={(e) => update({ timezone: e.target.value })} placeholder="Area/City" className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="font-semibold text-text-secondary">
            Latitude
            <input type="number" step="any" value={form.latitude} onChange={(e) => update({ latitude: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm" />
          </label>
          <label className="font-semibold text-text-secondary">
            Longitude
            <input type="number" step="any" value={form.longitude} onChange={(e) => update({ longitude: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm" />
          </label>
        </div>

        <div className="sm:col-span-2">
          <fieldset className="rounded-lg border border-border p-3">
            <legend className="px-1 font-semibold text-text-secondary">Available experiences</legend>
            <div className="flex flex-wrap gap-4 text-xs">
              {EXPERIENCES.map(([value, label]) => (
                <label key={value} className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.categories.includes(value)}
                    onChange={(e) =>
                      update({
                        categories: e.target.checked
                          ? [...form.categories, value]
                          : form.categories.filter((item) => item !== value),
                      })
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="sm:col-span-2">
          <label className="font-semibold text-text-secondary">Summary</label>
          <textarea rows={3} value={form.summary} onChange={(e) => update({ summary: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" />
        </div>

        <label className="sm:col-span-2 font-semibold text-text-secondary">
          Historical timeline <span className="font-normal text-text-muted">(one entry per line: year | event)</span>
          <textarea rows={3} value={form.history} onChange={(e) => update({ history: e.target.value })} placeholder="5th century BCE | Example event" className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm font-normal" />
        </label>

        <label className="sm:col-span-2 font-semibold text-text-secondary">
          Key places <span className="font-normal text-text-muted">(one per line)</span>
          <textarea rows={2} value={form.attractions} onChange={(e) => update({ attractions: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm font-normal" />
        </label>

        <div className="sm:col-span-2">
          <MediaUploadField assets={savedMedia} files={files} onFilesChange={onFilesChange} uploading={Boolean(uploadState)} />
        </div>
      </div>
    </ResponsiveDialog>
  );
}
