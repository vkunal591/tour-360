import React, { Suspense } from 'react';
import { SiteFeatureGate } from '@/components/site/SiteFeatureGate';
import { MarketplaceScreen } from '@/features/marketplace/MarketplaceScreen';

export default function MarketplacePage() {
  return (
    <SiteFeatureGate feature="marketplace">
      <Suspense fallback={<div className="mx-auto h-96 max-w-7xl animate-pulse rounded-3xl bg-elevated p-6" />}>
        <MarketplaceScreen />
      </Suspense>
    </SiteFeatureGate>
  );
}
