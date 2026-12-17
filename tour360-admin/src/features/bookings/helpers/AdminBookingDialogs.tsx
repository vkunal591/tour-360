'use client';

import React, { useState } from 'react';
import { ControlledInput, ControlledSelect } from '@/components/forms/ControlledFields';
import { FormDialog } from '@/components/ui/FormDialog';
import type { AdminBookingItem, BookingBranchOption } from '../bookings.model';

interface ReassignBranchDialogProps {
  item: AdminBookingItem | null;
  branches: BookingBranchOption[];
  targetBranchId: string;
  isPending: boolean;
  onClose: () => void;
  onChangeBranchId: (id: string) => void;
  onConfirm: () => void;
}

export function ReassignBranchDialog({
  item,
  branches,
  targetBranchId,
  isPending,
  onClose,
  onChangeBranchId,
  onConfirm,
}: ReassignBranchDialogProps) {
  return (
    <FormDialog
      open={Boolean(item)}
      onClose={onClose}
      title={`Reassign Operating Branch · ${item?.bookingCode ?? ''}`}
      size="sm"
      submitLabel="Confirm Reassignment"
      isPending={isPending}
      submitDisabled={!targetBranchId}
      onSubmit={onConfirm}
    >
      <ControlledSelect
        label="Select Target Branch"
        value={targetBranchId}
        placeholder="Choose branch..."
        options={branches.map((br) => ({ value: br.id, label: `${br.name} (${br.branchCode})` }))}
        onValueChange={onChangeBranchId}
      />
    </FormDialog>
  );
}

export function QuoteCustomActivityDialog({
  item,
  isPending,
  onClose,
  onSubmit,
}: {
  item: { bookingCode: string; activityId: string; description: string } | null;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (payload: { activityId: string; feasible: boolean; extraChargeMinor: number; branchNotes: string }) => void;
}) {
  const [extraMinor, setExtraMinor] = useState(0);
  const [notes, setNotes] = useState('');
  const [feasible, setFeasible] = useState(true);

  return (
    <FormDialog
      open={Boolean(item)}
      onClose={onClose}
      title={`Quote Custom Activity · ${item?.bookingCode ?? ''}`}
      size="sm"
      submitLabel="Submit Quote"
      isPending={isPending}
      onSubmit={() => item && onSubmit({ activityId: item.activityId, feasible, extraChargeMinor: extraMinor, branchNotes: notes })}
    >
      <p className="rounded-lg bg-elevated p-3 text-xs text-text-secondary">{item?.description}</p>
      <label className="mt-3 flex items-center gap-2 text-xs font-semibold text-text-secondary">
        <input type="checkbox" checked={feasible} onChange={(e) => setFeasible(e.target.checked)} className="h-4 w-4 accent-primary" />
        Request is operationally feasible (move to Policy Approval)
      </label>
      <ControlledInput
        label="Additional Bespoke Charge (minor units)"
        type="number"
        min={0}
        value={String(extraMinor)}
        onValueChange={(val) => setExtraMinor(Math.max(0, Number(val) || 0))}
      />
      <ControlledInput
        label="Concierge / Feasibility Notes"
        value={notes}
        placeholder="Assigned historian notes or custom setup schedule..."
        onValueChange={setNotes}
      />
    </FormDialog>
  );
}
