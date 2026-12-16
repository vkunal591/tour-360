'use client';

import React from 'react';
import { ControlledSelect } from '@/components/forms/ControlledFields';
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
