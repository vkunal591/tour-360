import React, { Suspense } from 'react';
import { AdminBookingsScreen } from '@/features/bookings/AdminBookingsScreen';

export default function AdminBookingsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-text-muted">Loading bookings...</div>}>
      <AdminBookingsScreen />
    </Suspense>
  );
}
