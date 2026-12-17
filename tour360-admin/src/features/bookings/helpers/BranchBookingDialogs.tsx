'use client';

import React from 'react';
import { ControlledInput, ControlledSelect, ControlledTextarea } from '@/components/forms/ControlledFields';
import { FormDialog } from '@/components/ui/FormDialog';
import type { BookingGuideOption, BranchBookingItem } from '../bookings.model';

interface AssignGuideDialogProps {
  target: BranchBookingItem | null;
  verifiedGuides: BookingGuideOption[];
  guideId: string;
  isPending: boolean;
  onClose: () => void;
  onChangeGuideId: (id: string) => void;
  onSubmit: () => void;
}

export function AssignGuideDialog({
  target,
  verifiedGuides,
  guideId,
  isPending,
  onClose,
  onChangeGuideId,
  onSubmit,
}: AssignGuideDialogProps) {
  return (
    <FormDialog
      open={Boolean(target)}
      onClose={onClose}
      title={`Assign Verified Guide · ${target?.bookingCode ?? ''}`}
      size="sm"
      submitLabel="Assign Guide"
      pendingLabel="Assigning..."
      isPending={isPending}
      submitDisabled={verifiedGuides.length === 0}
      onSubmit={onSubmit}
    >
      <ControlledSelect
        label="Select Verified Branch Guide"
        value={guideId}
        placeholder={verifiedGuides.length === 0 ? 'No verified guides in branch' : undefined}
        options={verifiedGuides.map((g) => ({ value: g.id, label: g.fullName }))}
        onValueChange={onChangeGuideId}
      />
    </FormDialog>
  );
}

interface QuoteActivityDialogProps {
  target: BranchBookingItem | null;
  extraChargeMinor: number;
  branchNotes: string;
  isPending: boolean;
  onClose: () => void;
  onChangeCharge: (val: number) => void;
  onChangeNotes: (val: string) => void;
  onSubmit: () => void;
}

export function QuoteActivityDialog({
  target,
  extraChargeMinor,
  branchNotes,
  isPending,
  onClose,
  onChangeCharge,
  onChangeNotes,
  onSubmit,
}: QuoteActivityDialogProps) {
  return (
    <FormDialog
      open={Boolean(target)}
      onClose={onClose}
      title={`Quote Custom Activity · ${target?.bookingCode ?? ''}`}
      subtitle={target?.activityRequests?.[0]?.description}
      size="md"
      submitLabel="Send Quote to Head Office"
      pendingLabel="Submitting..."
      isPending={isPending}
      onSubmit={onSubmit}
    >
      <ControlledInput
        type="number"
        label="Extra Charge (Minor Units)"
        min={0}
        value={String(extraChargeMinor)}
        onValueChange={(v) => onChangeCharge(Math.max(0, Math.round(Number(v) || 0)))}
      />
      <ControlledTextarea
        label="Operational Feasibility Notes"
        value={branchNotes}
        onValueChange={onChangeNotes}
      />
    </FormDialog>
  );
}
