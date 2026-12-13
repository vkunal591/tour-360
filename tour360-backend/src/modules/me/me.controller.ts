import { Controller, Get, Param, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedPrincipal,
  CurrentUser,
} from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class MeController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getProfile(@CurrentUser() principal: AuthenticatedPrincipal) {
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

  @Get('permissions')
  async getResolvedPermissions(@CurrentUser() principal: AuthenticatedPrincipal) {
    return principal.resolved;
  }

  @Get('notifications')
  async listNotifications(@CurrentUser() principal: AuthenticatedPrincipal) {
    const where =
      principal.userType === 'customer'
        ? { customerId: principal.userId }
        : principal.userType === 'guide'
          ? { guideId: principal.userId }
          : { staffId: principal.userId };

    return this.prisma.notification.findMany({
      where,
      orderBy: { createdAtUtc: 'desc' },
      take: 30,
    });
  }

  @Patch('notifications/:id/read')
  async markNotificationRead(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
  ) {
    const where =
      principal.userType === 'customer'
        ? { id, customerId: principal.userId }
        : principal.userType === 'guide'
          ? { id, guideId: principal.userId }
          : { id, staffId: principal.userId };

    await this.prisma.notification.updateMany({
      where,
      data: { readAtUtc: new Date() },
    });
    return { id, read: true };
  }
}
