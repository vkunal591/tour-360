'use client';

import React from 'react';
import Link from 'next/link';
import { FieldErrors, UseFormRegister } from 'react-hook-form';
import { BOOKING_TYPES, BookingCreateValues, CurrencyCode } from '@tour360/shared-contracts';
import { SelectField, TextInputField } from '@/components/forms/FormField';
import { AppButton } from '@/components/ui/AppButton';
import { PublicPackageOption } from '../bookings.model';

interface NewBookingFormFieldsProps {
  register: UseFormRegister<BookingCreateValues>;
  errors: FieldErrors<BookingCreateValues>;
  enabledPackages: PublicPackageOption[];
  selectedPkg?: PublicPackageOption;
  languageOptions: Array<{ value: string; label: string }>;
  activityNote: string;
  onActivityNoteChange: (next: string) => void;
  participants: number;
  unitMinor: number;
  unitCurrency: CurrencyCode;
  isSubmitting: boolean;
  loadingLabel: string;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
}

export function NewBookingFormFields({
  register,
  errors,
  enabledPackages,
  selectedPkg,
  languageOptions,
  activityNote,
  onActivityNoteChange,
  participants,
  unitMinor,
  unitCurrency,
  isSubmitting,
  loadingLabel,
  formatPrice,
}: NewBookingFormFieldsProps) {
  const modeOptions = (
    selectedPkg?.bookingModes?.length
      ? BOOKING_TYPES.filter((mode) => selectedPkg.bookingModes?.includes(mode))
      : BOOKING_TYPES
  ).map((b) => ({ value: b, label: b.replace('_', ' ').toUpperCase() }));

  return (
    <>
      <SelectField
        label="Virtual Tour Package"
        registration={register('tourPackageId')}
        options={
          enabledPackages.length > 0
            ? enabledPackages.map((p) => ({
                value: p.id,
                label: `${p.title} (${formatPrice(Number(p.basePriceMinor), p.baseCurrency)})`,
              }))
            : [{ value: '', label: 'No enabled packages available' }]
        }
        error={errors.tourPackageId}
        required
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField
          label="Booking Mode"
          registration={register('bookingType')}
          options={modeOptions}
          error={errors.bookingType}
          required
        />
        <TextInputField
          label="Participants"
          type="number"
          min={1}
          max={100}
          registration={register('participantCount')}
          error={errors.participantCount}
          required
        />
        <SelectField
          label="Guide Language"
          registration={register('language')}
          options={
            languageOptions.length > 0
              ? languageOptions
              : [{ value: '', label: 'No enabled guide languages' }]
          }
          error={errors.language}
          required
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-text-secondary">
          Custom Activity Request (Triggers Branch Quote Before Payment)
        </label>
        <textarea
          rows={3}
          value={activityNote}
          onChange={(e) => onActivityNoteChange(e.target.value)}
          placeholder="e.g. Request 15-min Pietra Dura craftsman Q&A or dedicated heritage angle..."
          className="w-full rounded-2xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-text-primary outline-none focus:border-primary"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-primary-soft/40 p-4 text-sm">
        <div>
          <span className="block text-xs font-semibold text-text-muted">Estimated Total</span>
          <span className="text-xs text-text-secondary">
            {participants} pax × {formatPrice(unitMinor, unitCurrency)}
          </span>
        </div>
        <span className="font-mono text-xl font-extrabold text-primary">
          {formatPrice(unitMinor * participants, unitCurrency)}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/tours" className="text-xs font-semibold text-text-muted hover:text-primary">
          Compare live tour slots →
        </Link>
        <AppButton
          type="submit"
          icon="checkCircle"
          loading={isSubmitting}
          loadingLabel={loadingLabel}
          disabled={enabledPackages.length === 0 || languageOptions.length === 0}
          className="w-full justify-center py-3 text-sm sm:w-auto sm:px-8"
        >
          Lock Slot &amp; Confirm Booking
        </AppButton>
      </div>
    </>
  );
}
