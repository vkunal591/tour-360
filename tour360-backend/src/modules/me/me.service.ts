import { Injectable } from '@nestjs/common';
import { BaseService } from '../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../core/database/prisma.service';
import { MeProfileResponse } from './me.model';

@Injectable()
export class MeService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, undefined, 'Profile');
  }

  async getProfile(principal: AuthenticatedPrincipal): Promise<MeProfileResponse | null> {
    if (principal.userType === 'customer') {
      const customer = await this.prisma.customer.findUnique({
        where: { id: principal.userId },
        select: {
          id: true,
          email: true,
          phone: true,
          fullName: true,
          avatarUrl: true,
          preferredLanguage: true,
          preferredCurrency: true,
        },
      });
      return customer
        ? { ...customer, userType: 'customer', orgScopeLevel: null, branchId: null }
        : null;
    }

    if (principal.userType === 'guide') {
      const guide = await this.prisma.guide.findUnique({
        where: { id: principal.userId },
        select: {
          id: true,
          email: true,
          phone: true,
          fullName: true,
          avatarUrl: true,
          preferredLanguage: true,
          branchId: true,
          verificationStatus: true,
        },
      });
      return guide
        ? {
            ...guide,
            userType: 'guide',
            preferredCurrency: 'USD',
            orgScopeLevel: 'branch',
          }
        : null;
    }

    const staff = await this.prisma.adminStaff.findUnique({
      where: { id: principal.userId },
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        avatarUrl: true,
        preferredLanguage: true,
        orgScopeLevel: true,
        branchId: true,
      },
    });
    return staff ? { ...staff, preferredCurrency: 'USD', userType: 'staff' } : null;
  }

  private notificationWhere(principal: AuthenticatedPrincipal, id?: string) {
    const actorFilter =
      principal.userType === 'customer'
        ? { customerId: principal.userId }
        : principal.userType === 'guide'
          ? { guideId: principal.userId }
          : { staffId: principal.userId };

    return id ? { id, ...actorFilter } : actorFilter;
  }

  async listNotifications(principal: AuthenticatedPrincipal) {
    return this.prisma.notification.findMany({
      where: this.notificationWhere(principal),
      orderBy: { createdAtUtc: 'desc' },
      take: 30,
    });
  }

  async markNotificationRead(principal: AuthenticatedPrincipal, id: string) {
    await this.prisma.notification.updateMany({
      where: this.notificationWhere(principal, id),
      data: { readAtUtc: new Date() },
    });
    return { id, read: true };
  }
}
