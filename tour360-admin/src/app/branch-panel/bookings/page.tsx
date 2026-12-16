import React, { Suspense } from 'react';
import { BranchBookingsScreen } from '@/features/bookings/BranchBookingsScreen';

export default function BranchBookingsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <BranchBookingsScreen />
    </Suspense>
  );
}
