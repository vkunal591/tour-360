'use client';

import React, { Suspense } from 'react';
import { AdminBranchesScreen } from '@/features/branches/AdminBranchesScreen';

export default function AdminBranchesPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminBranchesScreen />
    </Suspense>
  );
}
