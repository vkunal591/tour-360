'use client';

import React from 'react';
import { PERMISSIONS, PermissionKey } from '@tour360/shared-contracts';
import { AuthRouteGuard } from '@/components/auth/AuthRouteGuard';
import { PortalShell, SidebarNavItem } from '@/components/layout/PortalShell';
import { useAuthStore } from '@/store/useAuthStore';

const BRANCH_ROUTE_PERMISSIONS: Record<string, PermissionKey[]> = {
  '/branch-panel': [PERMISSIONS.BOOKING_READ, PERMISSIONS.SESSION_OPERATE],
  '/branch-panel/bookings': [PERMISSIONS.BOOKING_READ],
  '/branch-panel/employees': [PERMISSIONS.EMPLOYEE_MANAGE, PERMISSIONS.BRANCH_READ],
  '/branch-panel/guides': [PERMISSIONS.BRANCH_READ, PERMISSIONS.SCHEDULE_MANAGE],
  '/branch-panel/live-console': [PERMISSIONS.SESSION_OPERATE],
  '/branch-panel/orders': [PERMISSIONS.INVENTORY_READ, PERMISSIONS.ORDER_READ],
  '/branch-panel/submissions': [PERMISSIONS.DESTINATION_SUBMIT, PERMISSIONS.PACKAGE_SUBMIT],
  '/branch-panel/finance': [PERMISSIONS.FINANCE_BRANCH_READ],
  '/branch-panel/profile': [PERMISSIONS.BRANCH_READ],
};

export default function BranchPanelLayout({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const orgScope = useAuthStore((s) => s.orgScope);
  const isGuide = user?.userType === 'guide';
  const ownershipType = orgScope?.ownershipType ?? 'company_owned';

  const navItems: SidebarNavItem[] = [
    ...(!isGuide
      ? [
          {
            id: 'branch-dashboard',
            label: 'Dashboard',
            icon: 'layoutDashboard' as const,
            href: '/branch-panel',
          },
        ]
      : []),
    {
      id: 'branch-ops',
      label: 'Tour Operations',
      icon: 'calendar',
      defaultOpen: true,
      children: [
        {
          label: 'Live Guide Console',
          href: '/branch-panel/live-console',
          permission: PERMISSIONS.SESSION_OPERATE,
        },
        {
          label: 'Assigned Bookings',
          href: '/branch-panel/bookings',
          permission: PERMISSIONS.BOOKING_READ,
        },
        ...(!isGuide
          ? [
              {
                label: 'Activity Quotes',
                href: '/branch-panel/bookings?tab=quote',
                permission: PERMISSIONS.BOOKING_READ,
              },
            ]
          : []),
      ],
    },
    {
      id: 'branch-team',
      label: isGuide ? 'My Schedule' : 'Team & Guides',
      icon: 'users',
      children: [
        ...(!isGuide
          ? [
              {
                label: 'Branch Employees',
                href: '/branch-panel/employees',
                permission: PERMISSIONS.BRANCH_READ,
              },
            ]
          : []),
        {
          label: isGuide ? 'My Availability Windows' : 'Local Guides & Schedules',
          href: '/branch-panel/guides',
          permission: PERMISSIONS.SCHEDULE_MANAGE,
        },
      ],
    },
    ...(!isGuide
      ? [
          {
            id: 'branch-orders',
            label: 'Inventory & Orders',
            icon: 'package' as const,
            children: [
              {
                label: 'Fulfilment Orders',
                href: '/branch-panel/orders',
                permission: PERMISSIONS.ORDER_READ,
              },
              {
                label: 'Allocated Stock',
                href: '/branch-panel/orders?tab=inventory',
                permission: PERMISSIONS.INVENTORY_READ,
              },
            ],
          },
        ]
      : []),
    ...(ownershipType === 'company_owned' && !isGuide
      ? [
          {
            id: 'branch-submissions',
            label: 'Branch Submissions',
            icon: 'upload' as const,
            children: [
              {
                label: 'All Submissions',
                href: '/branch-panel/submissions',
                permission: PERMISSIONS.BRANCH_READ,
              },
              {
                label: 'Pending Review',
                href: '/branch-panel/submissions?tab=pending_approval',
                permission: PERMISSIONS.BRANCH_READ,
              },
            ],
          },
        ]
      : []),
    ...(!isGuide
      ? [
          {
            id: 'branch-finance',
            label: 'Finance & Profile',
            icon: 'wallet' as const,
            children: [
              {
                label: 'Branch Settlements',
                href: '/branch-panel/finance',
                permission: PERMISSIONS.FINANCE_BRANCH_READ,
              },
              {
                label: 'Branch Profile & Docs',
                href: '/branch-panel/profile',
                permission: PERMISSIONS.BRANCH_READ,
              },
            ],
          },
        ]
      : []),
    ...(orgScope?.level === 'global' && !isGuide
      ? [
          {
            id: 'ho-switch',
            label: 'Head Office Admin',
            icon: 'shieldCheck' as const,
            href: '/admin',
          },
        ]
      : []),
  ];

  return (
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
      <AuthRouteGuard portal="branch" routePermissions={BRANCH_ROUTE_PERMISSIONS}>
        {children}
      </AuthRouteGuard>
    </PortalShell>
  );
}
