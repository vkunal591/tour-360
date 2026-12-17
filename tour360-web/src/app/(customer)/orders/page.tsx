import React, { Suspense } from 'react';
import { CustomerOrdersScreen } from '@/features/orders/CustomerOrdersScreen';

export default function CustomerOrdersPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-surface" />}>
      <CustomerOrdersScreen />
    </Suspense>
  );
}
