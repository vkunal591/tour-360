'use client';

import React, { useMemo } from 'react';
import { ControlledInput, ControlledSelect, ControlledTextarea } from '@/components/forms/ControlledFields';
import { ControlledSegmentedControl } from '@/components/forms/ControlledRichFields';
import { FormDialog } from '@/components/ui/FormDialog';
import { useAppTranslation } from '@/lib/i18n';
import type { PaymentRow, RefundFormState } from '../finance.model';

interface RefundFormDialogProps {
  open: boolean;
  form: RefundFormState;
  payments: PaymentRow[];
  isPending: boolean;
  onClose: () => void;
  onChange: (next: RefundFormState) => void;
  onSubmit: () => void;
}

export function RefundFormDialog({
  open, form, payments, isPending, onClose, onChange, onSubmit,
}: RefundFormDialogProps) {
  const { formatPrice } = useAppTranslation();
  const captured = useMemo(() => payments.filter((p) => p.status === 'captured'), [payments]);
  const selectedPayment = useMemo(
    () => captured.find((p) => p.id === form.paymentId),
    [captured, form.paymentId],
  );
  const paymentOptions = useMemo(
    () =>
      captured.map((p) => ({
        value: p.id,
        label: `${p.referenceType.toUpperCase()} · ${formatPrice(p.amountMinor, p.currency)} · ${p.customer?.fullName ?? p.gateway} (${p.id.slice(0, 8)})`,
      })),
    [captured, formatPrice],
  );

  const partialNum = Number(form.amountMinor);
  const invalidPartial =
    form.refundMode === 'partial' &&
    (!Number.isInteger(partialNum) ||
      partialNum <= 0 ||
      (selectedPayment ? partialNum > selectedPayment.amountMinor : false));

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title="Process Central Refund"
      subtitle="Select a captured payment or paste a Payment UUID, choose full or partial refund, and log a policy reason."
      size="md"
      submitLabel="Submit Refund"
      pendingLabel="Processing..."
      isPending={isPending}
      submitDisabled={!form.paymentId.trim() || !form.reason.trim() || invalidPartial}
      onSubmit={onSubmit}
    >
      {paymentOptions.length > 0 && (
        <ControlledSelect
          label="Captured Payments"
          value={selectedPayment ? form.paymentId : ''}
          placeholder="Select captured payment..."
          options={paymentOptions}
          onValueChange={(paymentId) => onChange({ ...form, paymentId })}
        />
      )}
      <ControlledInput
        label="Payment UUID"
        value={form.paymentId}
        placeholder="UUID of captured payment..."
        className="font-mono"
        required
        onValueChange={(paymentId) => onChange({ ...form, paymentId })}
      />
      <ControlledSegmentedControl
        label="Refund Mode"
        value={form.refundMode}
        options={[
          { value: 'full', label: selectedPayment ? `Full (${formatPrice(selectedPayment.amountMinor, selectedPayment.currency)})` : 'Full Captured Amount' },
          { value: 'partial', label: 'Partial Amount (Minor Units)' },
        ]}
        onValueChange={(mode) => onChange({ ...form, refundMode: mode as 'full' | 'partial' })}
      />
      {form.refundMode === 'partial' && (
        <ControlledInput
          label={`Partial Refund Amount (Minor Units${selectedPayment ? ` · Max ${selectedPayment.amountMinor}` : ''})`}
          type="number"
          min={1}
          max={selectedPayment?.amountMinor}
          value={form.amountMinor}
          placeholder="e.g. 50000"
          error={invalidPartial ? 'Enter a positive integer within the captured payment amount.' : undefined}
          required
          onValueChange={(amountMinor) => onChange({ ...form, amountMinor })}
        />
      )}
      <ControlledTextarea
        label="Refund Policy Reason"
        rows={3}
        value={form.reason}
        placeholder="Explain the customer issue or cancellation policy..."
        required
        onValueChange={(reason) => onChange({ ...form, reason })}
      />
    </FormDialog>
  );
}
