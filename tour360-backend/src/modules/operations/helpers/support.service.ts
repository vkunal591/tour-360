import { Injectable } from '@nestjs/common';
import { Prisma, TicketStatus } from '@prisma/client';
import * as crypto from 'crypto';
import { BaseService } from '../../../core/base/base.service';
import { assertSiteFeatureEnabled } from '../../../core/common/utils/site-capabilities';
import { PrismaService } from '../../../core/database/prisma.service';
import {
  CreateSupportTicketInput,
  UpdateSupportTicketInput,
} from '../operations.model';
import {
  createSupportTicketSchema,
  updateSupportTicketSchema,
} from '../operations.schema';

@Injectable()
export class SupportService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.supportTicket, 'Support ticket');
  }

  async createSupportTicket(customerId: string, body: CreateSupportTicketInput) {
    await assertSiteFeatureEnabled(this.prisma, 'customerSupport');
    const data = this.parse(
      createSupportTicketSchema,
      body,
      'Subject and initial message are required',
    );

    const ticketCode = `TKT-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    return this.prisma.supportTicket.create({
      data: {
        ticketCode,
        customerId,
        category: data.category || 'general',
        referenceId: data.referenceId,
        branchId: data.branchId,
        priority: data.priority ?? 'medium',
        status: TicketStatus.open,
        subject: data.subject,
        messagesJson: [
          {
            senderUserId: customerId,
            senderRole: 'customer',
            body: data.message,
            sentAtUtc: new Date().toISOString(),
          },
        ] as unknown as Prisma.InputJsonValue,
      },
    });
  }

  async listCustomerTickets(customerId: string) {
    return this.prisma.supportTicket.findMany({
      where: { customerId },
      orderBy: { createdAtUtc: 'desc' },
    });
  }

  async listAdminSupportTickets(query: { status?: TicketStatus; escalated?: string }) {
    return this.prisma.supportTicket.findMany({
      where: {
        ...(query.status ? { status: query.status } : {}),
        ...(query.escalated === 'true' ? { escalatedToHeadOffice: true } : {}),
      },
      include: {
        customer: { select: { id: true, fullName: true, email: true } },
        branch: { select: { id: true, name: true, branchCode: true, ownershipType: true } },
      },
      orderBy: [{ priority: 'desc' }, { createdAtUtc: 'desc' }],
    });
  }

  async updateAdminSupportTicket(
    ticketId: string,
    agentUserId: string,
    body: UpdateSupportTicketInput,
  ) {
    const data = this.parse(
      updateSupportTicketSchema,
      body,
      'Invalid support ticket update payload',
    );
    const ticket = await this.findByIdOrThrow(ticketId, {
      notFoundMessage: 'Support ticket not found',
    });

    const messages = Array.isArray(ticket.messagesJson)
      ? [...(ticket.messagesJson as Array<Record<string, unknown>>)]
      : [];

    if (data.replyMessage) {
      messages.push({
        senderUserId: agentUserId,
        senderRole: 'support_agent',
        body: data.replyMessage,
        sentAtUtc: new Date().toISOString(),
      });
    }

    const nextStatus = data.escalateToHeadOffice
      ? TicketStatus.escalated
      : data.status ?? ticket.status;

    const updated = await this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        status: nextStatus,
        ...(data.priority ? { priority: data.priority } : {}),
        ...(data.escalateToHeadOffice !== undefined
          ? { escalatedToHeadOffice: data.escalateToHeadOffice }
          : {}),
        ...(data.assignToSelf ? { assignedStaffId: agentUserId } : {}),
        messagesJson: messages as unknown as Prisma.InputJsonValue,
      },
    });

    await this.prisma.notification.create({
      data: {
        recipientType: 'customer',
        customerId: ticket.customerId,
        channel: 'in_app',
        templateKey: 'support.ticket_updated',
        title: `Ticket ${ticket.ticketCode} Updated`,
        body: `Your support ticket status is now ${nextStatus}.`,
        data: { ticketId: ticket.id, ticketCode: ticket.ticketCode, status: nextStatus },
      },
    });

    return updated;
  }
}
