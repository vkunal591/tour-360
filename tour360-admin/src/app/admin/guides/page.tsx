import React, { Suspense } from 'react';
import { AdminGuidesScreen } from '@/features/guides/AdminGuidesScreen';

export default function GuidesVerificationPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-text-muted">Loading guides directory...</div>}>
      <AdminGuidesScreen />
    </Suspense>
  );
}
