'use client';

import React, { Suspense } from 'react';
import { AdminDestinationsScreen } from '@/features/destinations/AdminDestinationsScreen';

export default function AdminDestinationsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminDestinationsScreen />
    </Suspense>
  );
}
