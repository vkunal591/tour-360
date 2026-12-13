export const OWNERSHIP_TYPES = ['company_owned', 'franchise'] as const;
export type OwnershipType = (typeof OWNERSHIP_TYPES)[number];

export const APPROVAL_STATUSES = [
  'draft',
  'pending_approval',
  'approved',
  'rejected',
  'published',
] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const EXPERIENCE_TYPES = [
  '2d_normal',
  '360',
  'vr_webxr',
  'historical_interactive',
] as const;
export type ExperienceType = (typeof EXPERIENCE_TYPES)[number];

export const DELIVERY_MODES = ['live', 'pre_recorded', 'hybrid'] as const;
export type DeliveryMode = (typeof DELIVERY_MODES)[number];

export const BOOKING_TYPES = [
  'group',
  'family',
  'private',
  'one_to_one',
  'corporate',
  'custom',
] as const;
export type BookingType = (typeof BOOKING_TYPES)[number];

export const BOOKING_STATUSES = [
  'draft',
  'pending_activity_quote',
  'pending_policy_approval',
  'awaiting_customer_confirm',
  'awaiting_payment',
  'payment_failed',
  'confirmed',
  'in_progress',
  'completed',
  'cancelled',
  'refund_pending',
  'refunded',
  'no_show',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const ORDER_STATUSES = [
  'awaiting_payment',
  'paid',
  'packing',
  'shipped',
  'delivered',
  'cancelled',
  'return_requested',
  'refunded',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STREAM_TOPOLOGIES = ['dual_stream', 'webrtc_only', 'bridged'] as const;
export type StreamTopology = (typeof STREAM_TOPOLOGIES)[number];

export const STEREO_LAYOUTS = ['mono', 'top_bottom', 'side_by_side'] as const;
export type StereoLayout = (typeof STEREO_LAYOUTS)[number];

export const THEME_MODES = ['light', 'dark', 'system'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

export const SUBMISSION_ENTITY_TYPES = ['destination', 'tour', 'package', 'product'] as const;
export type SubmissionEntityType = (typeof SUBMISSION_ENTITY_TYPES)[number];
