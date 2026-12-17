import { Injectable, Optional } from '@nestjs/common';
import { TicketStatus } from '@prisma/client';
import type { PublicSiteConfig } from '@tour360/shared-contracts';
import { PrismaService } from '../../core/database/prisma.service';
import { CmsService } from './helpers/cms.service';
import {
  AuditLogQuery,
  CreateCmsBannerInput,
  CreateCouponInput,
  CreateSupportTicketInput,
  PricingSettingsInput,
  RecordViolationInput,
  SubmitReviewInput,
  UpdateCmsBannerInput,
  UpdateSupportTicketInput,
} from './operations.model';
import { QualityService } from './helpers/quality.service';
import { ReportsService } from './helpers/reports.service';
import { SupportService } from './helpers/support.service';

@Injectable()
export class OperationsService {
  private readonly support: SupportService;
  private readonly quality: QualityService;
  private readonly cms: CmsService;
  private readonly reports: ReportsService;

  constructor(
    prisma: PrismaService,
    @Optional() support?: SupportService,
    @Optional() quality?: QualityService,
    @Optional() cms?: CmsService,
    @Optional() reports?: ReportsService,
  ) {
    this.support = support ?? new SupportService(prisma);
    this.quality = quality ?? new QualityService(prisma);
    this.cms = cms ?? new CmsService(prisma);
    this.reports = reports ?? new ReportsService(prisma);
  }

  createSupportTicket(customerId: string, body: CreateSupportTicketInput) {
    return this.support.createSupportTicket(customerId, body);
  }

  listCustomerTickets(customerId: string) {
    return this.support.listCustomerTickets(customerId);
  }

  listAdminSupportTickets(query: { status?: TicketStatus; escalated?: string }) {
    return this.support.listAdminSupportTickets(query);
  }

  updateAdminSupportTicket(
    ticketId: string,
    agentUserId: string,
    body: UpdateSupportTicketInput,
  ) {
    return this.support.updateAdminSupportTicket(ticketId, agentUserId, body);
  }

  getQualityScorecards() {
    return this.quality.getQualityScorecards();
  }

  recordFranchiseViolation(
    franchiseId: string,
    adminUserId: string,
    body: RecordViolationInput,
  ) {
    return this.quality.recordFranchiseViolation(franchiseId, adminUserId, body);
  }

  listPublicReviews(targetType?: string) {
    return this.quality.listPublicReviews(targetType);
  }

  submitCustomerReview(customerId: string, body: SubmitReviewInput) {
    return this.quality.submitCustomerReview(customerId, body);
  }

  listPublicBanners(placement?: string) {
    return this.cms.listPublicBanners(placement);
  }

  createCmsBanner(body: CreateCmsBannerInput) {
    return this.cms.createCmsBanner(body);
  }

  updateCmsBanner(id: string, body: UpdateCmsBannerInput) {
    return this.cms.updateCmsBanner(id, body);
  }

  listCoupons() {
    return this.cms.listCoupons();
  }

  createCoupon(body: CreateCouponInput) {
    return this.cms.createCoupon(body);
  }

  toggleCoupon(id: string, isActive: boolean) {
    return this.cms.toggleCoupon(id, isActive);
  }

  getOperationalAndFinancialReport(query?: { from?: string; to?: string }) {
    return this.reports.getOperationalAndFinancialReport(query);
  }

  getPricingSettings() {
    return this.cms.getPricingSettings();
  }

  savePricingSettings(staffId: string, body: PricingSettingsInput) {
    return this.cms.savePricingSettings(staffId, body);
  }

  getAdminSiteConfig(): Promise<PublicSiteConfig> {
    return this.cms.getAdminSiteConfig();
  }

  getSiteConfigHistory() {
    return this.cms.getSiteConfigHistory();
  }

  getPublicSiteConfig(): Promise<PublicSiteConfig> {
    return this.cms.getPublicSiteConfig();
  }

  saveAdminSiteConfig(staffId: string, input: unknown): Promise<PublicSiteConfig> {
    return this.cms.saveAdminSiteConfig(staffId, input);
  }

  listAuditLogs(query: AuditLogQuery) {
    return this.reports.listAuditLogs(query);
  }

  listApprovalLogs(limit = 50) {
    return this.reports.listApprovalLogs(limit);
  }
}
