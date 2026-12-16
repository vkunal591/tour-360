'use client';

import React, { Suspense } from 'react';
import { AdminSubmissionsScreen } from '@/features/submissions/AdminSubmissionsScreen';

export default function AdminSubmissionsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminSubmissionsScreen />
    </Suspense>
  );
}
