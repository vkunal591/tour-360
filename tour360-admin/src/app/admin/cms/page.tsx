import React, { Suspense } from 'react';
import { AdminCmsScreen } from '@/features/cms/AdminCmsScreen';

export default function AdminCmsAndCouponsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminCmsScreen />
    </Suspense>
  );
}
