import { BadRequestException, Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../../core/database/prisma.service';
import { buildMediaMtxUrls, signLiveKitJwt } from './livekit-token.helper';
import { StreamAuthHelperService } from './stream-auth-helper.service';
import { StreamingGateway } from './streaming.gateway';

@Injectable()
export class StreamSessionService extends BaseService {
  constructor(
    prisma: PrismaService,
    private readonly gateway: StreamingGateway,
    private readonly authHelper: StreamAuthHelperService,
  ) {
    super(prisma, prisma.tourSession, 'Tour session');
  }

  async startSession(sessionId: string, principal: AuthenticatedPrincipal) {
    const session = await this.findByIdOrThrow(sessionId, {
      include: { tourPackage: true, streamSession: true },
      notFoundMessage: 'Tour session not found',
    });
    this.assertBranchScope(principal, session.branchId, 'Session belongs to a different branch');

    if (session.status === 'completed' || session.status === 'cancelled') {
      throw new BadRequestException({
        code: ERROR_CODES.INVALID_STATE_TRANSITION,
        message: `Cannot start session in ${session.status} state`,
      });
    }

    const streamPath = `live/${session.id}`;
    const streamPublishKey =
      session.streamSession?.streamPublishKey ?? crypto.randomBytes(24).toString('hex');
    const hlsBase = (
      process.env.MEDIA_HLS_BASE_URL ?? 'https://cdn.tour360.example.com/hls'
    ).replace(/\/$/, '');
    const hlsPlaybackUrl = `${hlsBase}/${streamPath}/index.m3u8`;
    const livekitRoomName = session.streamSession?.livekitRoomName ?? `tour-room-${session.id}`;

    const [updatedSession, streamSession] = await this.prisma.$transaction([
      this.prisma.tourSession.update({ where: { id: session.id }, data: { status: 'live' } }),
      this.prisma.streamSession.upsert({
        where: { tourSessionId: session.id },
        create: {
          tourSessionId: session.id,
          streamTopology: 'dual_stream',
          mediamtxStreamPath: streamPath,
          streamPublishKey,
          hlsPlaybackUrl,
          livekitRoomName,
          startedAtUtc: new Date(),
          status: 'broadcasting',
        },
        update: {
          status: 'broadcasting',
          startedAtUtc: session.streamSession?.startedAtUtc ?? new Date(),
          hlsPlaybackUrl,
        },
      }),
    ]);

    const publisherToken = signLiveKitJwt({
      roomName: livekitRoomName,
      identity: principal.userId,
      name: principal.email ?? 'Tour Guide',
      canPublish: true,
      canSubscribe: true,
    });

    this.gateway.emitSessionStatus(session.id, 'live', {
      hlsPlaybackUrl: streamSession.hlsPlaybackUrl,
      streamTopology: streamSession.streamTopology,
    });

    return {
      tourSessionId: updatedSession.id,
      status: updatedSession.status,
      streamTopology: streamSession.streamTopology,
      mediamtx: buildMediaMtxUrls(
        streamSession.mediamtxStreamPath,
        streamSession.streamPublishKey,
        streamSession.hlsPlaybackUrl,
      ),
      livekit: {
        url: process.env.LIVEKIT_URL ?? 'wss://rtc.tour360.example.com',
        roomName: streamSession.livekitRoomName,
        publisherToken,
      },
    };
  }

  async endSession(
    sessionId: string,
    principal: AuthenticatedPrincipal,
    body?: { recordingAssetId?: string },
  ) {
    const session = await this.findByIdOrThrow(sessionId, {
      include: { streamSession: true },
      notFoundMessage: 'Tour session not found',
    });
    this.assertBranchScope(principal, session.branchId, 'Session belongs to a different branch');

    const now = new Date();
    const updated = await this.prisma.tourSession.update({
      where: { id: session.id },
      data: { status: 'completed' },
    });

    let streamStatus = 'ended';
    if (session.streamSession) {
      const endedStream = await this.prisma.streamSession.update({
        where: { tourSessionId: session.id },
        data: {
          status: 'ended',
          endedAtUtc: now,
          ...(body?.recordingAssetId ? { recordingAssetId: body.recordingAssetId } : {}),
        },
      });
      streamStatus = endedStream.status;
    }

    this.gateway.emitSessionStatus(session.id, 'completed', {
      streamStatus,
      endedAtUtc: now.toISOString(),
    });
    return { tourSessionId: updated.id, status: updated.status, streamStatus, endedAtUtc: now.toISOString() };
  }

  async joinSession(
    sessionId: string,
    principal: AuthenticatedPrincipal,
    body?: { handoffCode?: string },
  ) {
    const session = await this.findByIdOrThrow(sessionId, {
      include: {
        streamSession: true,
        destination: { select: { id: true, name: true, slug: true, country: true } },
        tourPackage: { include: { hotspots: { orderBy: { createdAtUtc: 'asc' } } } },
      },
      notFoundMessage: 'Tour session not found',
    });

    await this.authHelper.assertSessionViewerAuthorized(session, principal, body?.handoffCode);

    const hlsBase = (process.env.MEDIA_HLS_BASE_URL ?? 'https://cdn.tour360.example.com/hls').replace(/\/$/, '');
    const hlsPlaybackUrl = session.streamSession?.hlsPlaybackUrl ?? `${hlsBase}/live/${session.id}/index.m3u8`;
    const livekitRoomName = session.streamSession?.livekitRoomName ?? `tour-room-${session.id}`;
    const subscriberToken = signLiveKitJwt({
      roomName: livekitRoomName,
      identity: principal.userId,
      name: principal.email ?? 'Guest Explorer',
      canPublish: false,
      canSubscribe: true,
    });
    const stereoLayout = await this.authHelper.resolveStereoLayout(session.tourPackageId);

    return {
      tourSessionId: session.id,
      status: session.status,
      sessionType: session.sessionType,
      language: session.language,
      destination: session.destination,
      tourPackage: {
        id: session.tourPackage.id,
        title: session.tourPackage.title,
        deliveryMode: session.tourPackage.deliveryMode,
      },
      streamTopology: session.streamSession?.streamTopology ?? 'dual_stream',
      stereoLayout,
      hlsPlaybackUrl,
      livekit: {
        url: process.env.LIVEKIT_URL ?? 'wss://rtc.tour360.example.com',
        roomName: livekitRoomName,
        subscriberToken,
      },
      socketNamespace: '/realtime',
      hotspots: session.tourPackage.hotspots,
    };
  }
}
