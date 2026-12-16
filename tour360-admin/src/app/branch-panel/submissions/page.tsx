'use client';

import React, { Suspense } from 'react';
import { BranchSubmissionsScreen } from '@/features/submissions/BranchSubmissionsScreen';

export default function BranchSubmissionsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <BranchSubmissionsScreen />
    </Suspense>
  );
}
