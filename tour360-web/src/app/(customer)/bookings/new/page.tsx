'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { safeZodResolver } from '@/core/forms/safeZodResolver';
import { useQuery } from '@tanstack/react-query';
import {
  BOOKING_TYPES,
  BookingCreateValues,
  CurrencyCode,
  ENDPOINTS,
  TOAST_KEYS,
  bookingCreateSchema,
} from '@tour360/shared-contracts';
import { SelectField, TextInputField } from '@/components/forms/FormField';
import { SiteFeatureGate } from '@/components/site/SiteFeatureGate';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { isPublicExperienceEnabled, usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

interface PublicPackageOption {
  id: string;
  slug: string;
  title: string;
  experienceType: string;
  bookingModes?: string[];
  durationMinutes: number;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  destination?: { id: string; name: string; slug: string };
}

function NewBookingContent() {
  const { t, formatPrice, getErrorMessage } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const pushToast = useToastStore((s) => s.pushToast);
  const accessToken = useAuthStore((s) => s.accessToken);
  const router = useRouter();
  const searchParams = useSearchParams();

  const preselectedPkg = searchParams.get('packageId') ?? searchParams.get('tourId') ?? '';
  const preselectedDest = searchParams.get('destination') ?? searchParams.get('destinationId') ?? '';
  const preselectedMode = searchParams.get('mode') ?? 'private';
  const preselectedGuests = Number(searchParams.get('guests') || 2);
  const preselectedLang = searchParams.get('lang') ?? 'en';
  const preselectedDate = searchParams.get('date') ?? '';
  const preselectedGuest = searchParams.get('guest') ?? '';
  const preselectedActivity = searchParams.get('activity') ?? '';

  const initialActivityParts = [
    preselectedGuest ? `Guest: ${preselectedGuest}` : '',
    preselectedDate ? `Preferred Date: ${preselectedDate}` : '',
    preselectedActivity,
  ].filter(Boolean);

  const [activityNote, setActivityNote] = useState(initialActivityParts.join(' | '));

  const { data: packages = [] } = useQuery({
    queryKey: ['public', 'tours'],
    queryFn: async () =>
      (await apiClient.get<PublicPackageOption[]>(ENDPOINTS.DISCOVERY.TOURS, { skipAuth: true })).data,
  });
  const enabledPackages = useMemo(() => packages.filter((pkg) => {
    const features = siteConfig?.features;
    return features?.tourBookings === true &&
      isPublicExperienceEnabled(features, pkg.experienceType);
  }), [packages, siteConfig?.features]);
  const languageOptions = useMemo(
    () =>
      [
        { value: 'en', label: 'English (EN)' },
        { value: 'hi', label: 'Hindi (HI)' },
        { value: 'it', label: 'Italian (IT)' },
        { value: 'es', label: 'Spanish (ES)' },
      ].filter((option) =>
        siteConfig?.enabledLanguages.some((language) => language === option.value),
      ),
    [siteConfig?.enabledLanguages],
  );

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BookingCreateValues>({
    resolver: safeZodResolver(bookingCreateSchema),
    defaultValues: {
      tourPackageId: preselectedPkg || '00000000-0000-0000-0000-000000000001',
      bookingType: (['public', 'private', 'family'].includes(preselectedMode)
        ? preselectedMode
        : 'private') as BookingCreateValues['bookingType'],
      participantCount: Math.max(1, preselectedGuests),
      language: preselectedLang,
    },
  });

  useEffect(() => {
    if (enabledPackages.length === 0) return;
    if (preselectedPkg && enabledPackages.some((p) => p.id === preselectedPkg)) {
      setValue('tourPackageId', preselectedPkg);
      return;
    }
    if (preselectedDest) {
      const match = enabledPackages.find(
        (p) => p.destination?.slug === preselectedDest || p.destination?.id === preselectedDest,
      );
      if (match) {
        setValue('tourPackageId', match.id);
        return;
      }
    }
    setValue('tourPackageId', enabledPackages[0].id);
  }, [enabledPackages, preselectedPkg, preselectedDest, setValue]);

  useEffect(() => {
    const currentLanguage = watch('language');
    if (!languageOptions.some((option) => option.value === currentLanguage)) {
      setValue('language', languageOptions[0]?.value ?? '');
    }
  }, [languageOptions, setValue, watch]);

  const selectedPackageId = watch('tourPackageId');
  const participants = Number(watch('participantCount') || 1);
  const selectedPkg = enabledPackages.find((p) => p.id === selectedPackageId) ?? enabledPackages[0];

  const unitMinor = Number(selectedPkg?.basePriceMinor ?? 99900);
  const unitCurrency = (selectedPkg?.baseCurrency ?? 'INR') as CurrencyCode;

  const onSubmit = async (values: BookingCreateValues) => {
    if (!enabledPackages.some((pkg) => pkg.id === values.tourPackageId)) {
      pushToast({ variant: 'warning', message: 'No enabled tour package is available to book.' });
      return;
    }
    if (!languageOptions.some((option) => option.value === values.language)) {
      pushToast({ variant: 'warning', message: 'Select an enabled guide language before booking.' });
      return;
    }
    try {
      const payload: BookingCreateValues = {
        ...values,
        customActivities: activityNote.trim()
          ? [{ description: activityNote.trim() }]
          : undefined,
      };
      if (!accessToken) {
        pushToast({
          variant: 'warning',
          message: 'Please sign in as a customer to save a live booking.',
        });
        router.push('/login');
        return;
      }
      await apiClient.post(ENDPOINTS.BOOKINGS.CREATE, payload);
      pushToast({ variant: 'success', message: t(TOAST_KEYS.BOOKING_SLOT_LOCKED) });
      router.push('/bookings');
    } catch (err) {
      pushToast({ variant: 'error', message: getErrorMessage(err) });
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold uppercase tracking-tight text-text-primary sm:text-3xl">
            Book Virtual Tour
          </h1>
          <p className="text-xs text-text-muted sm:text-sm">
            Select a published package, participant count, and optional custom branch quote
            activity.
          </p>
        </div>
        <Link href="/bookings" className="text-xs font-bold text-primary hover:underline">
          ← Back to Bookings
        </Link>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="spatial-glass space-y-5 rounded-3xl p-6 shadow-xl"
      >
        {(preselectedGuest || preselectedDate) && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/25 bg-primary-soft px-4 py-2.5 text-xs text-text-primary">
            <span>
              <strong>Prefilled Journey:</strong>{' '}
              {preselectedGuest ? `Traveler ${preselectedGuest}` : 'Custom Inquiry'}
              {preselectedDate ? ` · Target Date ${preselectedDate}` : ''}
            </span>
            <span className="font-mono font-bold text-primary uppercase">
              {preselectedMode} · {preselectedGuests} pax
            </span>
          </div>
        )}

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
            options={(selectedPkg?.bookingModes?.length
              ? BOOKING_TYPES.filter((mode) => selectedPkg.bookingModes?.includes(mode))
              : BOOKING_TYPES
            ).map((b) => ({ value: b, label: b.replace('_', ' ').toUpperCase() }))}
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
            onChange={(e) => setActivityNote(e.target.value)}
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

        <button
          type="submit"
          disabled={isSubmitting || enabledPackages.length === 0 || languageOptions.length === 0}
          className="w-full rounded-full bg-primary py-3 text-sm font-bold text-white shadow-md transition hover:bg-primary-hover disabled:opacity-60"
        >
          {isSubmitting ? t('common.loading') : 'Lock Slot & Confirm Booking'}
        </button>
      </form>
    </div>
  );
}

export default function NewBookingPage() {
  return (
    <SiteFeatureGate feature="tourBookings">
      <Suspense fallback={<div className="mx-auto max-w-3xl h-72 animate-pulse rounded-3xl bg-surface" />}>
        <NewBookingContent />
      </Suspense>
    </SiteFeatureGate>
  );
}
