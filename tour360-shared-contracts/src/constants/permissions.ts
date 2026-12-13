/**
 * Granular API capability keys enforced by backend PermissionsGuard
 * and resolved dynamically on the client via GET /api/v1/me/permissions.
 *
 * NOTE: Roles and role-to-permission assignments are managed dynamically
 * in the Admin Panel (/admin/roles-permissions), never hardcoded here.
 */
export const PERMISSIONS = {
  // Customers & Staff
  CUSTOMER_READ: 'customer.read',
  CUSTOMER_UPDATE: 'customer.update',
  EMPLOYEE_MANAGE: 'employee.manage',

  // Geo & Branches & Franchises
  GEO_MANAGE: 'geo.manage',
  BRANCH_CREATE: 'branch.create',
  BRANCH_READ: 'branch.read',
  BRANCH_UPDATE: 'branch.update',
  FRANCHISE_APPROVE: 'franchise.approve',

  // Guides
  GUIDE_SUBMIT: 'guide.submit',
  GUIDE_VERIFY: 'guide.verify',
  GUIDE_ASSIGN: 'guide.assign',
  SCHEDULE_MANAGE: 'schedule.manage',

  // Destinations (Head Office + Company-Owned Branch Submissions)
  DESTINATION_CREATE: 'destination.create',
  DESTINATION_UPDATE: 'destination.update',
  DESTINATION_PROPOSE: 'destination.propose',
  DESTINATION_SUBMIT: 'destination.submit',
  DESTINATION_REVIEW: 'destination.review',
  DESTINATION_APPROVE: 'destination.approve',
  DESTINATION_REJECT: 'destination.reject',
  DESTINATION_PUBLISH: 'destination.publish',

  // Tours & Packages
  TOUR_CREATE: 'tour.create',
  TOUR_SUBMIT: 'tour.submit',
  TOUR_REVIEW: 'tour.review',
  TOUR_APPROVE: 'tour.approve',
  TOUR_REJECT: 'tour.reject',
  TOUR_PUBLISH: 'tour.publish',
  PACKAGE_MANAGE: 'package.manage',
  PACKAGE_SUBMIT: 'package.submit',
  PACKAGE_APPROVE: 'package.approve',
  PRICING_MANAGE: 'pricing.manage',

  // Bookings, Activities & Live Sessions
  BOOKING_READ: 'booking.read',
  BOOKING_UPDATE: 'booking.update',
  BOOKING_CANCEL: 'booking.cancel',
  ACTIVITY_QUOTE: 'activity.quote',
  ACTIVITY_APPROVE: 'activity.approve',
  SESSION_OPERATE: 'session.operate',

  // Payments & Finance
  PAYMENT_READ: 'payment.read',
  PAYMENT_REFUND: 'payment.refund',
  FINANCE_BRANCH_READ: 'finance.branch_read',
  FINANCE_SETTLE: 'finance.settle',

  // Products, Inventory & Orders
  PRODUCT_MANAGE: 'product.manage',
  PRODUCT_SUBMIT: 'product.submit',
  PRODUCT_REVIEW: 'product.review',
  PRODUCT_APPROVE: 'product.approve',
  PRODUCT_REJECT: 'product.reject',
  PRODUCT_PUBLISH: 'product.publish',
  INVENTORY_READ: 'inventory.read',
  INVENTORY_UPDATE: 'inventory.update',
  ORDER_READ: 'order.read',
  ORDER_MANAGE: 'order.manage',

  // Support, Quality, CMS, Reports, Audit & RBAC Settings
  SUPPORT_MANAGE: 'support.manage',
  QUALITY_REVIEW: 'quality.review',
  MARKETING_MANAGE: 'marketing.manage',
  REPORT_READ: 'report.read',
  AUDIT_READ: 'audit.read',
  SETTINGS_MANAGE: 'settings.manage',
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const PERMISSION_MODULES: Array<{
  module: string;
  labelKey: string;
  permissions: PermissionKey[];
}> = [
  {
    module: 'rbac_settings',
    labelKey: 'admin.modules.rbacSettings',
    permissions: [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.EMPLOYEE_MANAGE, PERMISSIONS.AUDIT_READ],
  },
  {
    module: 'customers',
    labelKey: 'admin.modules.customers',
    permissions: [PERMISSIONS.CUSTOMER_READ, PERMISSIONS.CUSTOMER_UPDATE],
  },
  {
    module: 'geo_branches',
    labelKey: 'admin.modules.geoBranches',
    permissions: [
      PERMISSIONS.GEO_MANAGE,
      PERMISSIONS.BRANCH_CREATE,
      PERMISSIONS.BRANCH_READ,
      PERMISSIONS.BRANCH_UPDATE,
      PERMISSIONS.FRANCHISE_APPROVE,
    ],
  },
  {
    module: 'guides_schedules',
    labelKey: 'admin.modules.guidesSchedules',
    permissions: [
      PERMISSIONS.GUIDE_SUBMIT,
      PERMISSIONS.GUIDE_VERIFY,
      PERMISSIONS.GUIDE_ASSIGN,
      PERMISSIONS.SCHEDULE_MANAGE,
    ],
  },
  {
    module: 'destinations',
    labelKey: 'admin.modules.destinations',
    permissions: [
      PERMISSIONS.DESTINATION_CREATE,
      PERMISSIONS.DESTINATION_UPDATE,
      PERMISSIONS.DESTINATION_PROPOSE,
      PERMISSIONS.DESTINATION_SUBMIT,
      PERMISSIONS.DESTINATION_REVIEW,
      PERMISSIONS.DESTINATION_APPROVE,
      PERMISSIONS.DESTINATION_REJECT,
      PERMISSIONS.DESTINATION_PUBLISH,
    ],
  },
  {
    module: 'tours_packages',
    labelKey: 'admin.modules.toursPackages',
    permissions: [
      PERMISSIONS.TOUR_CREATE,
      PERMISSIONS.TOUR_SUBMIT,
      PERMISSIONS.TOUR_REVIEW,
      PERMISSIONS.TOUR_APPROVE,
      PERMISSIONS.TOUR_REJECT,
      PERMISSIONS.TOUR_PUBLISH,
      PERMISSIONS.PACKAGE_MANAGE,
      PERMISSIONS.PACKAGE_SUBMIT,
      PERMISSIONS.PACKAGE_APPROVE,
      PERMISSIONS.PRICING_MANAGE,
    ],
  },
  {
    module: 'bookings_sessions',
    labelKey: 'admin.modules.bookingsSessions',
    permissions: [
      PERMISSIONS.BOOKING_READ,
      PERMISSIONS.BOOKING_UPDATE,
      PERMISSIONS.BOOKING_CANCEL,
      PERMISSIONS.ACTIVITY_QUOTE,
      PERMISSIONS.ACTIVITY_APPROVE,
      PERMISSIONS.SESSION_OPERATE,
    ],
  },
  {
    module: 'marketplace_orders',
    labelKey: 'admin.modules.marketplaceOrders',
    permissions: [
      PERMISSIONS.PRODUCT_MANAGE,
      PERMISSIONS.PRODUCT_SUBMIT,
      PERMISSIONS.PRODUCT_REVIEW,
      PERMISSIONS.PRODUCT_APPROVE,
      PERMISSIONS.PRODUCT_REJECT,
      PERMISSIONS.PRODUCT_PUBLISH,
      PERMISSIONS.INVENTORY_READ,
      PERMISSIONS.INVENTORY_UPDATE,
      PERMISSIONS.ORDER_READ,
      PERMISSIONS.ORDER_MANAGE,
    ],
  },
  {
    module: 'finance_payments',
    labelKey: 'admin.modules.financePayments',
    permissions: [
      PERMISSIONS.PAYMENT_READ,
      PERMISSIONS.PAYMENT_REFUND,
      PERMISSIONS.FINANCE_BRANCH_READ,
      PERMISSIONS.FINANCE_SETTLE,
    ],
  },
  {
    module: 'operations_growth',
    labelKey: 'admin.modules.operationsGrowth',
    permissions: [
      PERMISSIONS.SUPPORT_MANAGE,
      PERMISSIONS.QUALITY_REVIEW,
      PERMISSIONS.MARKETING_MANAGE,
      PERMISSIONS.REPORT_READ,
    ],
  },
];

export const SCOPE_LEVELS = ['global', 'country', 'state', 'city', 'branch'] as const;
export type ScopeLevel = (typeof SCOPE_LEVELS)[number];
