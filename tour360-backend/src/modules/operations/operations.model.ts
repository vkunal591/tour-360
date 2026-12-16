export type {
  CreateCmsBannerInput,
  CreateCouponInput,
  CreateSupportTicketInput,
  PricingSettingsInput,
  RecordViolationInput,
  SubmitReviewInput,
  UpdateCmsBannerInput,
  UpdateSupportTicketInput,
} from './operations.schema';

export interface AuditLogQuery {
  resourceType?: string;
  actorUserId?: string;
  branchId?: string;
  limit?: number;
}
