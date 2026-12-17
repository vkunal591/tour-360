'use client';

import React from 'react';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import type { PackageRow, SessionFormState } from '../destinations.model';

interface SessionFormDialogProps {
  open: boolean;
  editingSessionId: string | null;
  form: SessionFormState;
  packages: PackageRow[];
  branches: Array<{ id: string; name: string; branchCode: string }>;
  guides: Array<{ id: string; fullName: string; verificationStatus: string }>;
  isSaving: boolean;
  onClose: () => void;
  onChange: (next: SessionFormState) => void;
  onSave: () => void;
}

export function SessionFormDialog({
  open,
  editingSessionId,
  form,
  packages,
  branches,
  guides,
  isSaving,
  onClose,
  onChange,
  onSave,
}: SessionFormDialogProps) {
  const update = (patch: Partial<SessionFormState>) => onChange({ ...form, ...patch });

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      title={editingSessionId ? 'Edit Live Tour Session' : 'Schedule Live Tour Session'}
      size="md"
      footer={
        <button
          type="button"
          disabled={!form.startLocalIso || packages.length === 0 || branches.length === 0 || Number(form.capacity) < 1 || isSaving}
          onClick={onSave}
          className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          {editingSessionId ? 'Save Session' : 'Schedule Session'}
        </button>
      }
    >
      <div className="space-y-3 text-xs">
        <div>
          <label className="font-semibold text-text-secondary">Tour Package</label>
          <select
            value={form.packageId || packages[0]?.id || ''}
            onChange={(e) => update({ packageId: e.target.value })}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
          >
            {packages.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        <div>
          <label className="font-semibold text-text-secondary">Operating Branch</label>
          <select
            value={form.branchId || branches[0]?.id || ''}
            onChange={(e) => update({ branchId: e.target.value })}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
          >
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.branchCode})</option>)}
          </select>
        </div>
        <div>
          <label className="font-semibold text-text-secondary">Assigned Verified Guide</label>
          <select
            value={form.guideId}
            onChange={(e) => update({ guideId: e.target.value })}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
          >
            <option value="">Assign later</option>
            {guides.filter((g) => g.verificationStatus === 'verified').map((g) => (
              <option key={g.id} value={g.id}>{g.fullName}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="font-semibold text-text-secondary">Start Date &amp; Time (Local)</label>
          <input type="datetime-local" required value={form.startLocalIso} onChange={(e) => update({ startLocalIso: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="font-semibold text-text-secondary">Guest capacity</label>
          <input type="number" min="1" required value={form.capacity} onChange={(e) => update({ capacity: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" />
        </div>
        {branches.length === 0 && (
          <p className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs text-text-secondary">
            Add an operating branch before scheduling a bookable slot.
          </p>
        )}
        {packages.length === 0 && (
          <p className="rounded-lg border border-border bg-elevated/40 p-3 text-xs text-text-secondary">
            Create a tour package before scheduling a bookable slot.
          </p>
        )}
      </div>
    </ResponsiveDialog>
  );
}
