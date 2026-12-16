import React, { Suspense } from 'react';
import { BranchOrdersScreen } from '@/features/marketplace/BranchOrdersScreen';

export default function BranchOrdersAndInventoryPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <BranchOrdersScreen />
    </Suspense>
  );
}
