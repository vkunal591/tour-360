'use client';

import React from 'react';
import { AuthRouteGuard } from '@/components/auth/AuthRouteGuard';
import { PortalShell } from '@/components/layout/PortalShell';
import { ADMIN_NAV_ITEMS, ADMIN_ROUTE_PERMISSIONS } from '@/core/navigation/adminNav.config';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalShell
      portalTitle="Tour360"
      portalSubtitle="Virtual Tourism Governance"
      welcomeText="Tour360 Central Governance & Operations Console"
      navItems={ADMIN_NAV_ITEMS}
      footerNote="admin.<domain> · Dynamic RBAC"
    >
      <AuthRouteGuard portal="admin" routePermissions={ADMIN_ROUTE_PERMISSIONS}>
        {children}
      </AuthRouteGuard>
    </PortalShell>
  );
}
