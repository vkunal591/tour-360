import React, { Suspense } from 'react';
import { CustomerSupportScreen } from '@/features/support/CustomerSupportScreen';

export default function CustomerSupportPage() {
  return (
    <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl bg-surface" />}>
      <CustomerSupportScreen />
    </Suspense>
  );
}
