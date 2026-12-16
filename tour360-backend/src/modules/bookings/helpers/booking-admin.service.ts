import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { requireBranchScopeId } from '../../../core/common/utils/scope.util';
import { PrismaService } from '../../../core/database/prisma.service';

@Injectable()
export class BookingAdminService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.booking, 'Booking');
  }

  listBranchBookings(principal: AuthenticatedPrincipal) {
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
    return this.prisma.booking.findMany({
      where: { branchId },
      select: {
        id: true,
        bookingCode: true,
        bookingType: true,
        participantCount: true,
        language: true,
        status: true,
        guideId: true,
        packageSnapshot: true,
        createdAtUtc: true,
        activityRequests: true,
        customer: { select: { fullName: true } },
      },
      orderBy: { createdAtUtc: 'desc' },
    });
  }

  async assignBranchGuide(
    principal: AuthenticatedPrincipal,
    bookingId: string,
    guideId: string,
  ) {
    const branchId = principal.resolved.orgScope?.branchId;
    const [booking, guide] = await Promise.all([
      this.prisma.booking.findUnique({ where: { id: bookingId } }),
      this.prisma.guide.findUnique({ where: { id: guideId } }),
    ]);
    if (!booking || booking.branchId !== branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Outside branch scope',
      });
    }
    if (!guide || guide.branchId !== branchId || guide.verificationStatus !== 'verified') {
      throw new ConflictException({
        code: ERROR_CODES.GUIDE_UNAVAILABLE,
        message: 'Guide must be verified and assigned to your branch',
      });
    }
    return this.prisma.booking.update({ where: { id: bookingId }, data: { guideId } });
  }

  listAdminBookings() {
    return this.prisma.booking.findMany({
      include: {
        branch: { select: { id: true, name: true, branchCode: true, timezone: true } },
        destination: { select: { id: true, name: true, slug: true } },
        guide: { select: { id: true, fullName: true } },
        customer: { select: { id: true, fullName: true, email: true } },
        activityRequests: true,
      },
      orderBy: { createdAtUtc: 'desc' },
      take: 100,
    });
  }

  async reassignBranch(bookingId: string, branchId: string) {
    await this.findByIdOrThrow(bookingId, { notFoundMessage: 'Booking not found' });
    await this.findByIdOrThrow(branchId, {
      delegate: this.prisma.branch,
      notFoundMessage: 'Branch not found',
    });
    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { branchId, guideId: null },
      include: {
        branch: { select: { id: true, name: true, branchCode: true, timezone: true } },
      },
    });
  }
}
