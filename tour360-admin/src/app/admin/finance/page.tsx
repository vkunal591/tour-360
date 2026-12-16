import React, { Suspense } from 'react';
import { AdminFinanceScreen } from '@/features/finance/AdminFinanceScreen';

export default function AdminFinancePage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminFinanceScreen />
    </Suspense>
  );
}
