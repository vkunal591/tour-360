import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApprovalStatus } from '@prisma/client';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../../core/database/prisma.service';
import { SubmissionAction, SubmissionEntityKind } from '../submissions.model';

@Injectable()
export class SubmissionReviewService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.approvalLog, 'Submission');
  }

  private getDelegate(client: any, entityType: SubmissionEntityKind) {
    if (entityType === 'destination') return client.destination;
    if (entityType === 'package') return client.tourPackage;
    return client.product;
  }

  private resolveNextStatus(currentStatus: ApprovalStatus, action: SubmissionAction): ApprovalStatus {
    if (action === 'approve') {
      if (currentStatus !== ApprovalStatus.pending_approval) {
        throw new ConflictException({
          code: ERROR_CODES.INVALID_STATE_TRANSITION,
          message: `Cannot approve submission in status ${currentStatus}`,
        });
      }
      return ApprovalStatus.approved;
    }
    if (action === 'reject') {
      if (currentStatus !== ApprovalStatus.pending_approval) {
        throw new ConflictException({
          code: ERROR_CODES.INVALID_STATE_TRANSITION,
          message: `Cannot reject submission in status ${currentStatus}`,
        });
      }
      return ApprovalStatus.rejected;
    }
    if (action === 'publish') {
      if (
        currentStatus !== ApprovalStatus.approved &&
        currentStatus !== ApprovalStatus.pending_approval
      ) {
        throw new ConflictException({
          code: ERROR_CODES.INVALID_STATE_TRANSITION,
          message: `Cannot publish submission in status ${currentStatus}`,
        });
      }
      return ApprovalStatus.published;
    }
    return currentStatus;
  }

  async transitionSubmission(
    entityType: SubmissionEntityKind,
    entityId: string,
    action: SubmissionAction,
    reviewer: AuthenticatedPrincipal,
    comment?: string,
  ) {
    if (action === 'reject' && (!comment || comment.trim().length < 3)) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Rejection reason is required',
      });
    }

    const delegate = this.getDelegate(this.prisma, entityType);
    const existing = await delegate.findUnique({ where: { id: entityId } });
    if (!existing) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Submission not found' });
    }

    const currentStatus: ApprovalStatus = existing.approvalStatus;
    const nextStatus = this.resolveNextStatus(currentStatus, action);

    return this.prisma.$transaction(async (tx) => {
      const updated = await this.getDelegate(tx, entityType).update({
        where: { id: entityId },
        data: {
          approvalStatus: nextStatus,
          reviewedByStaffId: reviewer.userId,
          approvedAtUtc:
            nextStatus === ApprovalStatus.approved || nextStatus === ApprovalStatus.published
              ? new Date()
              : existing.approvedAtUtc,
          rejectionReason: action === 'reject' ? comment : null,
        },
      });

      if (existing.createdByBranchId) {
        await tx.approvalLog.create({
          data: {
            entityType,
            entityId,
            branchId: existing.createdByBranchId,
            submittedByStaffId: reviewer.userId,
            reviewerStaffId: reviewer.userId,
            reviewerRole: reviewer.resolved.roles[0]?.slug ?? null,
            fromStatus: currentStatus,
            toStatus: nextStatus,
            decision: action,
            comment,
          },
        });
      }

      return { id: updated.id, entityType, approvalStatus: updated.approvalStatus };
    });
  }
}
