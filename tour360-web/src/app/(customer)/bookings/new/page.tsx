import React, { Suspense } from 'react';
import { SiteFeatureGate } from '@/components/site/SiteFeatureGate';
import { NewBookingScreen } from '@/features/bookings/NewBookingScreen';

export default function NewBookingPage() {
  return (
    <SiteFeatureGate feature="tourBookings">
      <Suspense fallback={<div className="mx-auto h-72 max-w-3xl animate-pulse rounded-3xl bg-surface" />}>
        <NewBookingScreen />
      </Suspense>
    </SiteFeatureGate>
  );
}
