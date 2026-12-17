import React, { Suspense } from 'react';
import { SiteFeatureGate } from '@/components/site/SiteFeatureGate';
import { DestinationsExplorerScreen } from '@/features/destinations/DestinationsExplorerScreen';

export default function DestinationsPage() {
  return (
    <SiteFeatureGate feature="destinationDiscovery">
      <Suspense fallback={<div className="mx-auto h-96 max-w-7xl animate-pulse rounded-3xl bg-elevated p-6" />}>
        <DestinationsExplorerScreen />
      </Suspense>
    </SiteFeatureGate>
  );
}
