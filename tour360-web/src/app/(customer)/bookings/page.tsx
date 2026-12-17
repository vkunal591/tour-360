import React, { Suspense } from 'react';
import { CustomerBookingsScreen } from '@/features/bookings/CustomerBookingsScreen';

export default function CustomerBookingsPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-surface" />}>
      <CustomerBookingsScreen />
    </Suspense>
  );
}
