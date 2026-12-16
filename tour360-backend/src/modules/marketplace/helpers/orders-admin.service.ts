import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { OrderStatus } from '@prisma/client';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { requireBranchScopeId } from '../../../core/common/utils/scope.util';
import { PrismaService } from '../../../core/database/prisma.service';
import { serializeOrder } from './marketplace.helpers';
import { FulfilBranchOrderInput } from '../marketplace.model';
import { fulfilBranchOrderSchema } from '../marketplace.schema';

@Injectable()
export class OrdersAdminService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.order, 'Order');
  }

  async listBranchOrders(principal: AuthenticatedPrincipal) {
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
    const orders = await this.prisma.order.findMany({
      where: { fulfilmentBranchId: branchId },
      include: { customer: { select: { id: true, fullName: true, email: true } }, items: true },
      orderBy: { createdAtUtc: 'desc' },
    });
    return orders.map((o) => serializeOrder(o));
  }

  async listAdminOrders() {
    const orders = await this.prisma.order.findMany({
      include: {
        customer: { select: { id: true, fullName: true } },
        fulfilmentBranch: { select: { id: true, name: true, branchCode: true } },
        items: true,
      },
      orderBy: { createdAtUtc: 'desc' },
    });
    return orders.map((o) => serializeOrder(o));
  }

  async fulfilBranchOrder(
    orderId: string,
    principal: AuthenticatedPrincipal,
    body: FulfilBranchOrderInput,
  ) {
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
    const data = this.parse(
      fulfilBranchOrderSchema,
      body,
      'Invalid order fulfilment payload',
    );
    const order = await this.findByIdOrThrow(orderId, { notFoundMessage: 'Order not found' });
    if (order.fulfilmentBranchId !== branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Order assigned to a different branch',
      });
    }
    if (data.status === 'shipped' && !data.trackingNumber) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'trackingNumber is required when marking shipped',
      });
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: data.status as OrderStatus,
        ...(data.trackingNumber ? { trackingNumber: data.trackingNumber } : {}),
        ...(data.carrier ? { carrier: data.carrier } : {}),
        ...(data.status === 'shipped' ? { shippedAtUtc: new Date() } : {}),
        ...(data.status === 'delivered' ? { deliveredAtUtc: new Date() } : {}),
      },
      include: { items: true },
    });

    await this.prisma.notification.create({
      data: {
        recipientType: 'customer',
        customerId: order.customerId,
        channel: 'in_app',
        templateKey: `order.${data.status}`,
        title: `Order ${data.status}`,
        body: data.trackingNumber
          ? `Order ${order.orderCode} is ${data.status}. Tracking: ${data.trackingNumber}`
          : `Order ${order.orderCode} status updated to ${data.status}.`,
        data: { orderId: order.id, status: data.status },
      },
    });
    return serializeOrder(updated);
  }
}
