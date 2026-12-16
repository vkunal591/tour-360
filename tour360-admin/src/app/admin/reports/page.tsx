import React, { Suspense } from 'react';
import { AdminReportsScreen } from '@/features/reports/AdminReportsScreen';

export default function AdminReportsAndAuditPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminReportsScreen />
    </Suspense>
  );
}
