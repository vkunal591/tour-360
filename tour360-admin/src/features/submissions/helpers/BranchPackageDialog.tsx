'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import {
  CurrencyCode,
  DELIVERY_MODES,
  EXPERIENCE_TYPES,
  SUPPORTED_CURRENCY_CODES,
  TourPackageSubmissionValues,
  tourPackageSubmissionSchema,
} from '@tour360/shared-contracts';
import { MoneyInputField, SelectField, TextInputField } from '@/components/forms/FormField';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { safeZodResolver } from '@/core/forms/safeZodResolver';

interface BranchPackageDialogProps {
  open: boolean;
  destinations: Array<{ id: string; name: string }>;
  isPending: boolean;
  onClose: () => void;
  onSubmitValues: (values: TourPackageSubmissionValues, resetForm: () => void) => void;
}

export function BranchPackageDialog({
  open,
  destinations,
  isPending,
  onClose,
  onSubmitValues,
}: BranchPackageDialogProps) {
  const {
    register,
    control,
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TourPackageSubmissionValues>({
    resolver: safeZodResolver(tourPackageSubmissionSchema),
    defaultValues: {
      destinationId: destinations[0]?.id ?? '',
      title: '',
      experienceType: '360',
      deliveryMode: 'live',
      bookingModes: ['group', 'private'],
      durationMinutes: 60,
      minParticipants: 1,
      maxParticipants: 20,
      basePriceMinor: 99900,
      baseCurrency: 'INR',
      supportedLanguages: ['en'],
    },
  });

  const currentDestId = watch('destinationId');
  useEffect(() => {
    if (open && !currentDestId && destinations[0]?.id) {
      setValue('destinationId', destinations[0].id, { shouldValidate: true });
    }
  }, [open, currentDestId, destinations, setValue]);

  const selectedCurrency = (watch('baseCurrency') ?? 'INR') as CurrencyCode;

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      title="Submit New Tour Package for Approval"
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-xs font-semibold">
            Cancel
          </button>
          <button
            type="submit"
            form="branch-submission-form"
            disabled={isPending}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
          >
            {isPending ? 'Submitting...' : 'Submit for Approval'}
          </button>
        </>
      }
    >
      <form
        id="branch-submission-form"
        onSubmit={handleSubmit((v) => onSubmitValues(v, reset))}
        className="grid gap-4 sm:grid-cols-2"
      >
        <SelectField label="Destination" registration={register('destinationId')} options={destinations.map((d) => ({ value: d.id, label: d.name }))} error={errors.destinationId} required />
        <TextInputField label="Package Title" placeholder="e.g. Mehtab Bagh Sunset 360° Walk" registration={register('title')} error={errors.title} required />
        <SelectField label="Experience Type" registration={register('experienceType')} options={EXPERIENCE_TYPES.map((e) => ({ value: e, label: e.toUpperCase() }))} error={errors.experienceType} required />
        <SelectField label="Delivery Mode" registration={register('deliveryMode')} options={DELIVERY_MODES.map((m) => ({ value: m, label: m.toUpperCase() }))} error={errors.deliveryMode} required />
        <TextInputField label="Duration (Minutes)" type="number" registration={register('durationMinutes')} error={errors.durationMinutes} required />
        <SelectField label="Base Currency" registration={register('baseCurrency')} options={SUPPORTED_CURRENCY_CODES.map((c) => ({ value: c, label: c }))} error={errors.baseCurrency} required />
        <div className="sm:col-span-2">
          <MoneyInputField label="Base Price (Integer Minor Units)" name="basePriceMinor" control={control} currency={selectedCurrency} error={errors.basePriceMinor} required />
        </div>
      </form>
    </ResponsiveDialog>
  );
}
