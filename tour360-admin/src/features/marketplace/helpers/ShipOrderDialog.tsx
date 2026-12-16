'use client';

import React from 'react';
import { ControlledInput } from '@/components/forms/ControlledFields';
import { FormDialog } from '@/components/ui/FormDialog';
import type { BranchOrderRow } from '../marketplace.model';

interface ShipOrderDialogProps {
  shipTarget: BranchOrderRow | null;
  carrier: string;
  trackingNumber: string;
  isPending: boolean;
  onClose: () => void;
  onChangeCarrier: (val: string) => void;
  onChangeTracking: (val: string) => void;
  onSubmit: () => void;
}

export function ShipOrderDialog({
  shipTarget,
  carrier,
  trackingNumber,
  isPending,
  onClose,
  onChangeCarrier,
  onChangeTracking,
  onSubmit,
}: ShipOrderDialogProps) {
  return (
    <FormDialog
      open={Boolean(shipTarget)}
      onClose={onClose}
      title={`Dispatch Order · ${shipTarget?.orderCode ?? ''}`}
      size="sm"
      submitLabel="Confirm Shipment"
      pendingLabel="Updating..."
      isPending={isPending}
      submitDisabled={!carrier.trim() || !trackingNumber.trim()}
      onSubmit={onSubmit}
    >
      <ControlledInput label="Courier / Carrier" value={carrier} onValueChange={onChangeCarrier} />
      <ControlledInput
        label="Tracking Number"
        value={trackingNumber}
        placeholder="DHL-2026-44109"
        className="font-mono"
        onValueChange={onChangeTracking}
      />
    </FormDialog>
  );
}
