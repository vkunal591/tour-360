export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export const TOAST_KEYS = {
  AUTH_LOGIN_SUCCESS: 'toasts.auth.loginSuccess',
  AUTH_LOGOUT_SUCCESS: 'toasts.auth.logoutSuccess',
  AUTH_OTP_SENT: 'toasts.auth.otpSent',
  PREFERENCES_SAVED: 'toasts.preferences.saved',
  BRANCH_SUBMISSION_PENDING: 'toasts.branch.submissionCreatedPendingApproval',
  ADMIN_SUBMISSION_APPROVED: 'toasts.admin.submissionApproved',
  ADMIN_SUBMISSION_REJECTED: 'toasts.admin.submissionRejected',
  ADMIN_SUBMISSION_PUBLISHED: 'toasts.admin.submissionPublished',
  ADMIN_ROLE_CREATED: 'toasts.admin.roleCreated',
  ADMIN_ROLE_UPDATED: 'toasts.admin.roleUpdated',
  ADMIN_PERMISSIONS_UPDATED: 'toasts.admin.permissionsUpdated',
  ADMIN_STAFF_ROLES_UPDATED: 'toasts.admin.staffRolesUpdated',
  BOOKING_SLOT_LOCKED: 'toasts.booking.slotLocked',
  BOOKING_CONFIRMED: 'toasts.booking.confirmed',
  PAYMENT_FAILED: 'toasts.payment.failed',
  CART_ITEM_ADDED: 'toasts.cart.itemAdded',
  VR_HANDOFF_READY: 'toasts.vr.handoffCodeReady',
  NETWORK_OFFLINE: 'toasts.network.offline',
} as const;

export type ToastKey = (typeof TOAST_KEYS)[keyof typeof TOAST_KEYS];
