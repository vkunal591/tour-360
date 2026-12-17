import { Injectable } from '@nestjs/common';
import { BaseService } from '../../../core/base/base.service';
import { PrismaService } from '../../../core/database/prisma.service';
import { PermissionResolutionService } from './permission-resolution.service';
import { AccountStatus } from '../rbac.model';

@Injectable()
export class CustomersDirectoryService extends BaseService {
  constructor(
    prisma: PrismaService,
    private readonly permissionResolution: PermissionResolutionService,
  ) {
    super(prisma, prisma.customer, 'Customer');
  }

  async listCustomers() {
    const customers = await this.prisma.customer.findMany({
      include: { _count: { select: { bookings: true, orders: true, supportTickets: true } } },
      orderBy: { createdAtUtc: 'desc' },
    });
    return customers.map(({ passwordHash: _ignored, ...rest }) => rest);
  }

  async getCustomerDetail(customerId: string) {
    const customer = await this.findByIdOrThrow(customerId, {
      notFoundMessage: 'Customer not found',
      include: {
        bookings: {
          orderBy: { createdAtUtc: 'desc' },
          take: 10,
          select: { id: true, bookingCode: true, status: true, createdAtUtc: true },
        },
        orders: {
          orderBy: { createdAtUtc: 'desc' },
          take: 10,
          select: { id: true, orderCode: true, status: true, createdAtUtc: true },
        },
        _count: { select: { bookings: true, orders: true, supportTickets: true } },
      },
    });
    const { passwordHash: _ignored, ...rest } = customer;
    return rest;
  }

  async updateCustomerStatus(customerId: string, status: AccountStatus) {
    await this.findByIdOrThrow(customerId, { notFoundMessage: 'Customer not found' });
    const updated = await this.prisma.customer.update({
      where: { id: customerId },
      data: { status },
    });
    await this.permissionResolution.invalidateUser(customerId, 'customer');
    const { passwordHash: _ignored, ...rest } = updated;
    return rest;
  }

  async listAllPlatformAccounts() {
    const [customers, staff, guides] = await Promise.all([
      this.prisma.customer.findMany({
        select: { id: true, fullName: true, email: true, phone: true, status: true, createdAtUtc: true },
      }),
      this.prisma.adminStaff.findMany({
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          orgScopeLevel: true,
          branchId: true,
          status: true,
          createdAtUtc: true,
          staffRoles: { select: { roleId: true } },
        },
      }),
      this.prisma.guide.findMany({
        select: { id: true, fullName: true, email: true, phone: true, status: true, verificationStatus: true, createdAtUtc: true },
      }),
    ]);

    return [
      ...staff.map((s) => ({ ...s, userType: 'staff' as const })),
      ...guides.map((g) => ({
        id: g.id,
        fullName: g.fullName,
        email: g.email,
        phone: g.phone,
        userType: 'guide' as const,
        orgScopeLevel: 'branch',
        status: g.status,
        verificationStatus: g.verificationStatus,
        createdAtUtc: g.createdAtUtc,
      })),
      ...customers.map((c) => ({ ...c, userType: 'customer' as const, orgScopeLevel: 'global' })),
    ].sort((a, b) => new Date(b.createdAtUtc).getTime() - new Date(a.createdAtUtc).getTime());
  }
}
