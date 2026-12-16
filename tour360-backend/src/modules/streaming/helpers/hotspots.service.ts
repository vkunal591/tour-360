import { Injectable } from '@nestjs/common';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../../core/database/prisma.service';
import { StreamingGateway } from './streaming.gateway';
import {
  CreateHotspotInput,
  TriggerHotspotSpotlightInput,
  UpdateHotspotInput,
} from '../streaming.model';
import {
  createHotspotSchema,
  triggerHotspotSpotlightSchema,
  updateHotspotSchema,
} from '../streaming.schema';

@Injectable()
export class HotspotsService extends BaseService {
  constructor(
    prisma: PrismaService,
    private readonly gateway: StreamingGateway,
  ) {
    super(prisma, prisma.hotspot, 'Hotspot');
  }

  async createHotspot(input: CreateHotspotInput) {
    const data = this.parse(createHotspotSchema, input, 'Invalid hotspot payload');
    await this.findByIdOrThrow(data.tourPackageId, {
      delegate: this.prisma.tourPackage,
      select: { id: true },
      notFoundMessage: 'Tour package not found',
    });

    return this.prisma.hotspot.create({ data });
  }

  listHotspots() {
    return this.prisma.hotspot.findMany({
      include: {
        tourPackage: {
          select: { id: true, title: true, destination: { select: { id: true, name: true } } },
        },
      },
      orderBy: { createdAtUtc: 'desc' },
      take: 500,
    });
  }

  updateHotspot(id: string, body: UpdateHotspotInput) {
    const data = this.parse(updateHotspotSchema, body, 'Invalid hotspot update payload');
    return this.prisma.hotspot.update({ where: { id }, data });
  }

  deleteHotspot(id: string) {
    return this.prisma.hotspot.delete({ where: { id } });
  }

  async triggerHotspotSpotlight(
    sessionId: string,
    principal: AuthenticatedPrincipal,
    body: TriggerHotspotSpotlightInput,
  ) {
    const data = this.parse(
      triggerHotspotSpotlightSchema,
      body,
      'Invalid hotspot spotlight payload',
    );
    const session = await this.findByIdOrThrow(sessionId, {
      delegate: this.prisma.tourSession,
      select: { id: true, branchId: true },
      notFoundMessage: 'Tour session not found',
    });

    this.assertBranchScope(principal, session.branchId, 'Session belongs to a different branch');

    const payload = {
      sessionId: session.id,
      hotspotId: data.hotspotId,
      title: data.title,
      description: data.description ?? '',
      historicalFact: data.historicalFact ?? null,
      pitch: data.pitch ?? 0,
      yaw: data.yaw ?? 0,
      triggeredByUserId: principal.userId,
      triggeredAtUtc: new Date().toISOString(),
    };
    this.gateway.emitHotspotTrigger(session.id, payload);
    return { broadcast: true, ...payload };
  }
}
