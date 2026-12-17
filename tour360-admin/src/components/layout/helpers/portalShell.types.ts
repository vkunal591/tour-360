import type React from 'react';
import type { PermissionKey } from '@tour360/shared-contracts';
import type { AdminIconName } from '@/components/ui/AppIcon';

export interface NotificationRow {
  id: string;
  title: string;
  body: string;
  readAtUtc: string | null;
  createdAtUtc: string;
}

export interface SidebarChildItem {
  label: string;
  href: string;
  permission?: PermissionKey;
  permissions?: PermissionKey[];
}

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: AdminIconName;
  sectionLabel?: string;
  href?: string;
  permission?: PermissionKey;
  permissions?: PermissionKey[];
  defaultOpen?: boolean;
  children?: SidebarChildItem[];
}

export interface PortalShellProps {
  portalTitle: string;
  portalSubtitle: string;
  welcomeText: string;
  navItems: SidebarNavItem[];
  footerNote?: string;
  children: React.ReactNode;
}

export const PORTAL_PAGE_TITLES: Record<string, string> = {
  '/admin': 'Executive Dashboard',
  '/admin/customers': 'Customer Relations',
  '/admin/bookings': 'Bookings Desk',
  '/admin/guides': 'Guide Operations',
  '/admin/employees': 'Employees & Staff',
  '/admin/branches': 'Branches & Geo Network',
  '/admin/submissions': 'Approval Queue',
  '/admin/destinations': 'Destinations & Tours',
  '/admin/marketplace': 'Marketplace & Orders',
  '/admin/finance': 'Finance & Settlements',
  '/admin/quality': 'Quality & SLA Scorecards',
  '/admin/support': 'Support Desk',
  '/admin/cms': 'CMS & Promotions',
  '/admin/reports': 'Reports & Audit Logs',
  '/admin/users': 'Directory & Accounts',
  '/admin/roles-permissions': 'Roles & Permissions',
  '/admin/site-navigation': 'Site Navigation',
  '/admin/site-settings': 'Site Settings',
  '/admin/settings': 'Platform Settings',
  '/branch-panel': 'Branch Operations',
  '/branch-panel/bookings': 'Branch Bookings',
  '/branch-panel/guides': 'Branch Guides',
  '/branch-panel/employees': 'Branch Team',
  '/branch-panel/orders': 'Inventory & Fulfilment',
  '/branch-panel/submissions': 'Branch Submissions',
  '/branch-panel/live-console': 'Live Broadcast Console',
  '/branch-panel/finance': 'Branch Finance',
  '/branch-panel/profile': 'Branch Profile',
};

export function isNavRouteActive(
  pathname: string,
  currentSearch: string,
  href?: string,
  siblingHrefs?: string[],
): boolean {
  if (!href) return false;
  const [cleanHref, hrefQuery] = href.split('?');
  if (cleanHref === '/admin' || cleanHref === '/branch-panel') {
    return pathname === cleanHref;
  }
  const baseMatches = pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
  if (!baseMatches) return false;

  const currentParams = new URLSearchParams(currentSearch);
  if (hrefQuery) {
    const targetParams = new URLSearchParams(hrefQuery);
    for (const [k, v] of targetParams.entries()) {
      if (currentParams.get(k) !== v) return false;
    }
    return true;
  }

  if (siblingHrefs && siblingHrefs.length > 0) {
    const siblingMatches = siblingHrefs.some((sib) => {
      if (!sib.includes('?') || sib.split('?')[0] !== cleanHref) return false;
      const sibParams = new URLSearchParams(sib.split('?')[1]);
      for (const [k, v] of sibParams.entries()) {
        if (currentParams.get(k) !== v) return false;
      }
      return true;
    });
    if (siblingMatches) return false;
  }
  return true;
}
