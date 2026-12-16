import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
import { BaseService } from '../../../core/base/base.service';
import { RedisService } from '../../../core/cache/redis.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../../core/database/prisma.service';
import { StreamAuthHelperService } from './stream-auth-helper.service';
import { StreamingGateway } from './streaming.gateway';

@Injectable()
export class VrPlaybackService extends BaseService {
  constructor(
    prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly gateway: StreamingGateway,
    private readonly authHelper: StreamAuthHelperService,
  ) {
    super(prisma, prisma.tourSession, 'Tour session');
  }

  async createVrHandoff(sessionId: string, principal: AuthenticatedPrincipal) {
    const session = await this.findByIdOrThrow(sessionId, {
      notFoundMessage: 'Tour session not found',
    });
    await this.authHelper.assertSessionViewerAuthorized(session, principal);

    const code = crypto.randomBytes(4).toString('hex').toUpperCase();
    const ttlSeconds = 300;
    await this.redis.set(
      `vr_handoff:${code}`,
      JSON.stringify({
        sessionId,
        userId: principal.userId,
        createdAtUtc: new Date().toISOString(),
      }),
      ttlSeconds,
    );

    const webBase = (process.env.WEB_APP_URL ?? 'https://tour360.example.com').replace(/\/$/, '');
    return {
      code,
      sessionId,
      expiresInSeconds: ttlSeconds,
      vrUrl: `${webBase}/virtual-tour/${sessionId}?handoff=${code}`,
    };
  }

  async getParticipants(sessionId: string, principal: AuthenticatedPrincipal) {
    const session = await this.findByIdOrThrow(sessionId, {
      select: { id: true, branchId: true, capacityTotal: true, capacityBooked: true },
      notFoundMessage: 'Tour session not found',
    });

    if (principal.userType !== 'customer') {
      this.assertBranchScope(principal, session.branchId, 'Session belongs to a different branch');
    }

    const connected = await this.gateway.listParticipants(sessionId);
    return {
      sessionId: session.id,
      capacityTotal: session.capacityTotal,
      capacityBooked: session.capacityBooked,
      connectedCount: connected.length,
      participants: connected,
    };
  }

  async getPlayback(sessionId: string, principal: AuthenticatedPrincipal) {
    const session = await this.findByIdOrThrow(sessionId, {
      include: {
        streamSession: true,
        tourPackage: { include: { hotspots: { orderBy: { createdAtUtc: 'asc' } } } },
      },
      notFoundMessage: 'Tour session not found',
    });
    await this.authHelper.assertSessionViewerAuthorized(session, principal);

    let recordedManifest: string | null = null;
    if (session.streamSession?.recordingAssetId) {
      const asset = await this.prisma.mediaAsset.findUnique({
        where: { id: session.streamSession.recordingAssetId },
        select: { hlsManifestUrl: true, cdnUrl: true },
      });
      recordedManifest = asset?.hlsManifestUrl ?? asset?.cdnUrl ?? null;
    }

    const stereoLayout = await this.authHelper.resolveStereoLayout(session.tourPackageId);
    return {
      tourSessionId: session.id,
      status: session.status,
      streamTopology: session.streamSession?.streamTopology ?? 'dual_stream',
      hlsPlaybackUrl: recordedManifest ?? session.streamSession?.hlsPlaybackUrl ?? null,
      stereoLayout,
      hotspots: session.tourPackage.hotspots,
    };
  }
}
