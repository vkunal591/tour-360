'use client';

import React from 'react';
import { AuthRouteGuard } from '@/components/auth/AuthRouteGuard';
import { PortalShell } from '@/components/layout/PortalShell';
import { BRANCH_ROUTE_PERMISSIONS, buildBranchNavItems } from '@/core/navigation/branchNav.config';
import { useAuthStore } from '@/store/useAuthStore';

export default function BranchPanelLayout({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const orgScope = useAuthStore((s) => s.orgScope);
  const isGuide = user?.userType === 'guide';
  const ownershipType = orgScope?.ownershipType ?? 'franchise';

  const navItems = buildBranchNavItems({
    isGuide,
    ownershipType,
    isGlobalScope: orgScope?.level === 'global',
  });

  return (
    <AuthRouteGuard portal="branch" routePermissions={BRANCH_ROUTE_PERMISSIONS}>
      <PortalShell
        portalTitle="Tour360"
        portalSubtitle={
          isGuide
            ? 'Guide Live Console'
            : ownershipType === 'franchise'
              ? 'Franchise Portal'
              : 'Company Branch Portal'
        }
        welcomeText={
          isGuide
            ? 'Tour360 Verified Guide Operations Console'
            : `Tour360 ${
                ownershipType === 'franchise' ? 'Franchise Operations' : 'Company-Owned Branch'
              } Console`
        }
        navItems={navItems}
        footerNote={`Scope: ${isGuide ? 'guide' : ownershipType}`}
      >
        {children}
      </PortalShell>
    </AuthRouteGuard>
  );
}
