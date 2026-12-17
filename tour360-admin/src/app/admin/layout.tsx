'use client';

import React from 'react';
import { AuthRouteGuard } from '@/components/auth/AuthRouteGuard';
import { PortalShell } from '@/components/layout/PortalShell';
import { ADMIN_NAV_ITEMS, ADMIN_ROUTE_PERMISSIONS } from '@/core/navigation/adminNav.config';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthRouteGuard portal="admin" routePermissions={ADMIN_ROUTE_PERMISSIONS}>
      <PortalShell
        portalTitle="Tour360"
        portalSubtitle="Virtual Tourism Governance"
        welcomeText="Tour360 Central Governance & Operations Console"
        navItems={ADMIN_NAV_ITEMS}
        footerNote="Central Governance · Dynamic RBAC"
      >
        {children}
      </PortalShell>
    </AuthRouteGuard>
  );
}
