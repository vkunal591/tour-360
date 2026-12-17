'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  BookingCreateValues,
  bookingCreateSchema,
  CurrencyCode,
  TOAST_KEYS,
} from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import { PageHeader } from '@/components/ui/PageHeader';
import { safeZodResolver } from '@/core/forms/safeZodResolver';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { useAppTranslation } from '@/lib/i18n';
import { isPublicExperienceEnabled, usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { createCustomerBooking, fetchPublicTourPackages } from './bookings.api';
import { BOOKING_LANGUAGE_OPTIONS } from './bookings.model';
import { NewBookingFormFields } from './helpers/NewBookingFormFields';

export function NewBookingScreen() {
  const { t, formatPrice } = useAppTranslation();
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
  const preselectedPacing = searchParams.get('pacingStyle') ?? '';
  const preselectedWindow = searchParams.get('timeWindowId') ?? '';
  const preselectedCoupon = searchParams.get('coupon') ?? '';
  const preselectedOptionIds = (searchParams.get('customOptionIds') ?? '').split(',').filter(Boolean);

  const [activityNote, setActivityNote] = useState(preselectedActivity);

  const { data: packages = [] } = useQuery({
    queryKey: ['public', 'tours'],
    queryFn: fetchPublicTourPackages,
  });

  const enabledPackages = useMemo(
    () =>
      packages.filter((pkg) => {
        const features = siteConfig?.features;
        return features?.tourBookings === true && isPublicExperienceEnabled(features, pkg.experienceType);
      }),
    [packages, siteConfig?.features],
  );

  const languageOptions = useMemo(
    () =>
      BOOKING_LANGUAGE_OPTIONS.filter((option) =>
        siteConfig?.enabledLanguages.some((language) => language === option.value),
      ),
    [siteConfig?.enabledLanguages],
  );

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<BookingCreateValues>({
    resolver: safeZodResolver(bookingCreateSchema),
    defaultValues: {
      tourPackageId: preselectedPkg || '00000000-0000-0000-0000-000000000001',
      bookingType: (['public', 'private', 'family', 'group', 'custom'].includes(preselectedMode)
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

  const bookingMutation = useToastMutation({
    mutationFn: createCustomerBooking,
    successMessage: t(TOAST_KEYS.BOOKING_SLOT_LOCKED),
    onSuccess: () => router.push('/bookings'),
  });

  const selectedPackageId = watch('tourPackageId');
  const participants = Number(watch('participantCount') || 1);
  const selectedPkg = enabledPackages.find((p) => p.id === selectedPackageId) ?? enabledPackages[0];
  const unitMinor = Number(selectedPkg?.basePriceMinor ?? 99900);
  const unitCurrency = (selectedPkg?.baseCurrency ?? 'INR') as CurrencyCode;

  const onSubmit = (values: BookingCreateValues) => {
    if (!enabledPackages.some((pkg) => pkg.id === values.tourPackageId)) {
      pushToast({ variant: 'warning', message: 'No enabled tour package is available to book.' });
      return;
    }
    if (!languageOptions.some((option) => option.value === values.language)) {
      pushToast({ variant: 'warning', message: 'Select an enabled guide language before booking.' });
      return;
    }
    if (!accessToken) {
      pushToast({ variant: 'warning', message: 'Please sign in as a customer to save a live booking.' });
      router.push('/login');
      return;
    }
    bookingMutation.mutate({
      ...values,
      travelerName: preselectedGuest || undefined,
      pacingStyle: preselectedPacing || undefined,
      preferredDate: preselectedDate || undefined,
      timeWindowId: preselectedWindow || undefined,
      couponCode: preselectedCoupon || undefined,
      customActivityOptionIds: preselectedOptionIds.length > 0 ? preselectedOptionIds : undefined,
      customActivities: activityNote.trim() ? [{ description: activityNote.trim() }] : undefined,
    });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Live Room Reservation"
        title="Book Virtual Tour"
        subtitle="Select a published package, participant count, and optional custom branch quote activity."
        actions={
          <Link href="/bookings">
            <AppButton variant="secondary" size="sm" icon="chevronLeft">
              Back to Bookings
            </AppButton>
          </Link>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} className="spatial-glass space-y-5 rounded-3xl p-6 shadow-xl">
        {(preselectedGuest || preselectedDate) && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/25 bg-primary-soft px-4 py-2.5 text-xs text-text-primary">
            <span>
              <strong>Prefilled Journey:</strong> {preselectedGuest ? `Traveler ${preselectedGuest}` : 'Custom Inquiry'}
              {preselectedDate ? ` · Target Date ${preselectedDate}` : ''}
            </span>
            <span className="font-mono font-bold uppercase text-primary">{preselectedMode} · {preselectedGuests} pax</span>
          </div>
        )}

        <NewBookingFormFields
          register={register}
          errors={errors}
          enabledPackages={enabledPackages}
          selectedPkg={selectedPkg}
          languageOptions={languageOptions}
          activityNote={activityNote}
          onActivityNoteChange={setActivityNote}
          participants={participants}
          unitMinor={unitMinor}
          unitCurrency={unitCurrency}
          isSubmitting={bookingMutation.isPending}
          loadingLabel={t('common.loading')}
          formatPrice={formatPrice}
        />
      </form>
    </div>
  );
}
