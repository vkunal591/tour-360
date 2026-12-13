'use client';

import React from 'react';
import { PERMISSIONS, PermissionKey } from '@tour360/shared-contracts';
import { AuthRouteGuard } from '@/components/auth/AuthRouteGuard';
import { PortalShell, SidebarNavItem } from '@/components/layout/PortalShell';

const ADMIN_ROUTE_PERMISSIONS: Record<string, PermissionKey[]> = {
  '/admin/customers': [PERMISSIONS.CUSTOMER_READ],
  '/admin/employees': [PERMISSIONS.EMPLOYEE_MANAGE],
  '/admin/users': [PERMISSIONS.CUSTOMER_READ],
  '/admin/roles-permissions': [PERMISSIONS.SETTINGS_MANAGE],
  '/admin/branches': [PERMISSIONS.BRANCH_READ],
  '/admin/destinations': [PERMISSIONS.DESTINATION_CREATE],
  '/admin/submissions': [PERMISSIONS.DESTINATION_REVIEW],
  '/admin/bookings': [PERMISSIONS.BOOKING_READ],
  '/admin/guides': [PERMISSIONS.GUIDE_VERIFY],
  '/admin/marketplace': [PERMISSIONS.PRODUCT_MANAGE, PERMISSIONS.ORDER_READ],
  '/admin/finance': [PERMISSIONS.PAYMENT_READ],
  '/admin/settings': [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.PRICING_MANAGE],
  '/admin/site-navigation': [PERMISSIONS.SETTINGS_MANAGE],
  '/admin/site-settings': [PERMISSIONS.SETTINGS_MANAGE],
  '/admin/support': [PERMISSIONS.SUPPORT_MANAGE],
  '/admin/quality': [PERMISSIONS.QUALITY_REVIEW],
  '/admin/cms': [PERMISSIONS.MARKETING_MANAGE],
  '/admin/reports': [PERMISSIONS.REPORT_READ],
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const navItems: SidebarNavItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: 'layoutDashboard',
      sectionLabel: 'Overview',
      href: '/admin',
    },
    {
      id: 'users-actors',
      label: 'User & Staff Management',
      icon: 'users',
      sectionLabel: 'Operations & Fulfillment',
      children: [
        { label: 'Customers Directory', href: '/admin/customers', permission: PERMISSIONS.CUSTOMER_READ },
        { label: 'Employees & Staff', href: '/admin/employees', permission: PERMISSIONS.EMPLOYEE_MANAGE },
        { label: 'All Accounts', href: '/admin/users', permission: PERMISSIONS.CUSTOMER_READ },
        { label: 'Roles & Permissions', href: '/admin/roles-permissions', permission: PERMISSIONS.SETTINGS_MANAGE },
      ],
    },
    {
      id: 'guides',
      label: 'Guides Management',
      icon: 'award',
      children: [
        { label: 'All Tour Guides', href: '/admin/guides', permission: PERMISSIONS.GUIDE_VERIFY },
        { label: 'Pending Verification', href: '/admin/guides?status=pending', permission: PERMISSIONS.GUIDE_VERIFY },
        { label: 'Verified Guides', href: '/admin/guides?status=verified', permission: PERMISSIONS.GUIDE_VERIFY },
        { label: 'Suspended / Rejected', href: '/admin/guides?status=suspended', permission: PERMISSIONS.GUIDE_VERIFY },
      ],
    },
    {
      id: 'bookings',
      label: 'Tour Bookings & VR',
      icon: 'calendar',
      defaultOpen: true,
      children: [
        { label: 'All Tour Bookings', href: '/admin/bookings', permission: PERMISSIONS.BOOKING_READ },
        { label: '360° Panoramic', href: '/admin/bookings?mode=360', permission: PERMISSIONS.BOOKING_READ },
        { label: 'WebXR Headset VR', href: '/admin/bookings?mode=vr_webxr', permission: PERMISSIONS.BOOKING_READ },
        { label: '2D Guided Tours', href: '/admin/bookings?mode=2d_normal', permission: PERMISSIONS.BOOKING_READ },
        { label: 'Custom Activity Quotes', href: '/admin/bookings?tab=activities', permission: PERMISSIONS.BOOKING_READ },
      ],
    },
    {
      id: 'catalog-tours',
      label: 'Tours, Places & Media',
      icon: 'globe',
      sectionLabel: 'Catalog & Business',
      children: [
        { label: 'Destinations', href: '/admin/destinations', permission: PERMISSIONS.DESTINATION_CREATE },
        { label: 'Tour Packages', href: '/admin/destinations?tab=packages', permission: PERMISSIONS.DESTINATION_CREATE },
        { label: 'Scheduled Sessions', href: '/admin/destinations?tab=sessions', permission: PERMISSIONS.DESTINATION_CREATE },
        { label: 'Change Requests', href: '/admin/destinations?tab=change_requests', permission: PERMISSIONS.DESTINATION_REVIEW },
      ],
    },
    {
      id: 'geo-branches',
      label: 'Branches & Approvals',
      icon: 'building',
      children: [
        { label: 'Operating Branches', href: '/admin/branches', permission: PERMISSIONS.BRANCH_READ },
        { label: 'Franchise Agreements', href: '/admin/branches?tab=agreements', permission: PERMISSIONS.BRANCH_READ },
        { label: 'Geo Hierarchy', href: '/admin/branches?tab=geo', permission: PERMISSIONS.BRANCH_READ },
        { label: 'Approval Submissions', href: '/admin/submissions', permission: PERMISSIONS.DESTINATION_REVIEW },
        { label: 'Approval Logs', href: '/admin/submissions?tab=logs', permission: PERMISSIONS.DESTINATION_REVIEW },
      ],
    },
    {
      id: 'marketplace',
      label: 'Marketplace & Orders',
      icon: 'store',
      children: [
        { label: 'Product Catalogue', href: '/admin/marketplace', permission: PERMISSIONS.PRODUCT_MANAGE },
        { label: 'Physical Orders', href: '/admin/marketplace?tab=orders', permission: PERMISSIONS.ORDER_READ },
      ],
    },
    {
      id: 'finance',
      label: 'Finance & Gateways',
      icon: 'wallet',
      children: [
        { label: 'Commissions Ledger', href: '/admin/finance', permission: PERMISSIONS.PAYMENT_READ },
        { label: 'Payout Batches', href: '/admin/finance?tab=payouts', permission: PERMISSIONS.PAYMENT_READ },
        { label: 'Refunds History', href: '/admin/finance?tab=refunds', permission: PERMISSIONS.PAYMENT_READ },
        { label: 'Pricing & Gateways', href: '/admin/settings', permission: PERMISSIONS.PRICING_MANAGE },
      ],
    },
    {
      id: 'site-management',
      label: 'Site Settings',
      icon: 'globe',
      sectionLabel: 'Site Management',
      children: [
        { label: 'Site Settings Console', href: '/admin/site-settings', permission: PERMISSIONS.SETTINGS_MANAGE },
      ],
    },
    {
      id: 'support-quality',
      label: 'Support & Quality SLA',
      icon: 'headphones',
      children: [
        { label: 'Support Escalations', href: '/admin/support', permission: PERMISSIONS.SUPPORT_MANAGE },
        { label: 'Quality & Franchise SLA', href: '/admin/quality', permission: PERMISSIONS.QUALITY_REVIEW },
      ],
    },
    {
      id: 'cms',
      label: 'CMS & Promotions',
      icon: 'tag',
      children: [
        { label: 'CMS Hero Banners', href: '/admin/cms', permission: PERMISSIONS.MARKETING_MANAGE },
        { label: 'Promo Coupons', href: '/admin/cms?tab=coupons', permission: PERMISSIONS.MARKETING_MANAGE },
      ],
    },
    {
      id: 'reports-audit',
      label: 'Reports & Audit',
      icon: 'barChart',
      sectionLabel: 'Reports & Settings',
      children: [
        { label: 'Revenue Reports', href: '/admin/reports', permission: PERMISSIONS.REPORT_READ },
        { label: 'Audit Logs', href: '/admin/reports?tab=audit', permission: PERMISSIONS.REPORT_READ },
      ],
    },
    {
      id: 'branch-switch',
      label: 'Branch Portal',
      icon: 'map',
      href: '/branch-panel',
      permission: PERMISSIONS.BRANCH_READ,
    },
  ];

  return (
    <PortalShell
      portalTitle="Tour360"
      portalSubtitle="Virtual Tourism Governance"
      welcomeText="Tour360 Central Governance & Operations Console"
      navItems={navItems}
      footerNote="admin.<domain> · Dynamic RBAC"
    >
      <AuthRouteGuard portal="admin" routePermissions={ADMIN_ROUTE_PERMISSIONS}>
        {children}
      </AuthRouteGuard>
    </PortalShell>
  );
}
