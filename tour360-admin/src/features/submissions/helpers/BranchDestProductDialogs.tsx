'use client';

import React from 'react';
import type { CurrencyCode } from '@tour360/shared-contracts';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import type { GeoNode } from '@/features/branches/branches.model';
import type { BranchDestFormState, BranchProductFormState } from '../submissions.model';

export function BranchDestinationDialog({
  open,
  form,
  geoNodes,
  isPending,
  onClose,
  onChange,
  onSubmit,
}: {
  open: boolean;
  form: BranchDestFormState;
  geoNodes: GeoNode[];
  isPending: boolean;
  onClose: () => void;
  onChange: (next: BranchDestFormState) => void;
  onSubmit: () => void;
}) {
  const countries = geoNodes.filter((g) => g.nodeType === 'country');
  const states = geoNodes.filter((g) => g.nodeType === 'state' && (!form.countryId || g.parentId === form.countryId));
  const cities = geoNodes.filter((g) => g.nodeType === 'city' && (!form.stateId || g.parentId === form.stateId));
  const update = (patch: Partial<BranchDestFormState>) => onChange({ ...form, ...patch });

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      title="Submit Branch Destination for Approval"
      size="lg"
      footer={
        <button
          type="button"
          disabled={!form.name.trim() || !form.countryId || !form.stateId || !form.cityId || form.summary.trim().length < 20 || !form.filmingConsent || isPending}
          onClick={onSubmit}
          className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          Submit Destination
        </button>
      }
    >
      <div className="grid gap-3 text-xs sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="font-semibold text-text-secondary">Destination Name</label>
          <input value={form.name} onChange={(e) => update({ name: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="font-semibold text-text-secondary">Country</label>
          <select value={form.countryId} onChange={(e) => update({ countryId: e.target.value, stateId: '', cityId: '' })} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm">
            <option value="">Select Country...</option>
            {countries.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="font-semibold text-text-secondary">State / Region</label>
          <select value={form.stateId} onChange={(e) => update({ stateId: e.target.value, cityId: '' })} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm">
            <option value="">Select State...</option>
            {states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="font-semibold text-text-secondary">City</label>
          <select value={form.cityId} onChange={(e) => update({ cityId: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm">
            <option value="">Select City...</option>
            {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="font-semibold text-text-secondary">Summary (min 20 chars)</label>
          <textarea rows={3} value={form.summary} onChange={(e) => update({ summary: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" />
        </div>
        <label className="flex items-center gap-2 sm:col-span-2">
          <input type="checkbox" checked={form.filmingConsent} onChange={(e) => update({ filmingConsent: e.target.checked })} className="h-4 w-4 accent-primary" />
          <span className="text-text-secondary">Confirm local filming permit &amp; site consent verified</span>
        </label>
      </div>
    </ResponsiveDialog>
  );
}

export function BranchProductDialog({
  open,
  form,
  destinations,
  isPending,
  onClose,
  onChange,
  onSubmit,
}: {
  open: boolean;
  form: BranchProductFormState;
  destinations: Array<{ id: string; name: string }>;
  isPending: boolean;
  onClose: () => void;
  onChange: (next: BranchProductFormState) => void;
  onSubmit: () => void;
}) {
  const update = (patch: Partial<BranchProductFormState>) => onChange({ ...form, ...patch });

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      title="Submit Branch Handicraft / Product"
      size="md"
      footer={
        <button
          type="button"
          disabled={!form.sku.trim() || !form.title.trim() || form.description.trim().length < 15 || isPending}
          onClick={onSubmit}
          className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          Submit Product
        </button>
      }
    >
      <div className="space-y-3 text-xs">
        <div>
          <label className="font-semibold text-text-secondary">Linked Destination</label>
          <select value={form.destinationId || destinations[0]?.id || ''} onChange={(e) => update({ destinationId: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm">
            {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="font-semibold text-text-secondary">SKU</label><input value={form.sku} onChange={(e) => update({ sku: e.target.value })} placeholder="BR-CRAFT-01" className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm" /></div>
          <div><label className="font-semibold text-text-secondary">Weight (g)</label><input type="number" value={form.weightGrams} onChange={(e) => update({ weightGrams: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></div>
        </div>
        <div><label className="font-semibold text-text-secondary">Product Title</label><input value={form.title} onChange={(e) => update({ title: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="font-semibold text-text-secondary">Price (Minor)</label><input type="number" value={form.priceMinor} onChange={(e) => update({ priceMinor: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></div>
          <div>
            <label className="font-semibold text-text-secondary">Currency</label>
            <select value={form.currency} onChange={(e) => update({ currency: e.target.value as CurrencyCode })} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm">
              <option value="USD">USD</option><option value="INR">INR</option>
            </select>
          </div>
        </div>
        <div><label className="font-semibold text-text-secondary">Description (min 15 chars)</label><textarea rows={2} value={form.description} onChange={(e) => update({ description: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></div>
      </div>
    </ResponsiveDialog>
  );
}
