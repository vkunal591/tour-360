import React, { Suspense } from 'react';
import { AdminMarketplaceScreen } from '@/features/marketplace/AdminMarketplaceScreen';

export default function AdminMarketplacePage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminMarketplaceScreen />
    </Suspense>
  );
}
