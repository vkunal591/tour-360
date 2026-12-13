import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { AuthenticatedPrincipal } from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { StreamingGateway } from './streaming.gateway';

interface LiveKitTokenParams {
  roomName: string;
  identity: string;
  name: string;
  canPublish: boolean;
  canSubscribe: boolean;
}

@Injectable()
export class StreamingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly gateway: StreamingGateway,
  ) {}

  signLiveKitToken(params: LiveKitTokenParams): string {
    const apiKey = process.env.LIVEKIT_API_KEY ?? 'devkey';
    const apiSecret = process.env.LIVEKIT_API_SECRET ?? 'devsecret';
    const now = Math.floor(Date.now() / 1000);

    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString(
      'base64url',
    );
    const payload = Buffer.from(
      JSON.stringify({
        iss: apiKey,
        sub: params.identity,
        name: params.name,
        nbf: now - 5,
        iat: now,
        exp: now + 6 * 3600,
        video: {
          roomJoin: true,
          room: params.roomName,
          canPublish: params.canPublish,
          canSubscribe: params.canSubscribe,
          canPublishData: true,
        },
      }),
    ).toString('base64url');

    const signature = crypto
      .createHmac('sha256', apiSecret)
      .update(`${header}.${payload}`)
      .digest('base64url');

    return `${header}.${payload}.${signature}`;
  }

  async startSession(sessionId: string, principal: AuthenticatedPrincipal) {
    const session = await this.prisma.tourSession.findUnique({
      where: { id: sessionId },
      include: {
        tourPackage: true,
        streamSession: true,
      },
    });

    if (!session) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Tour session not found',
      });
    }

    this.assertBranchScope(principal, session.branchId);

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
      this.prisma.tourSession.update({
        where: { id: session.id },
        data: { status: 'live' },
      }),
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

    const rtmpBase = (
      process.env.MEDIAMTX_RTMP_URL ?? 'rtmp://stream.tour360.example.com:1935'
    ).replace(/\/$/, '');
    const srtBase = (
      process.env.MEDIAMTX_SRT_URL ?? 'srt://stream.tour360.example.com:8890'
    ).replace(/\/$/, '');
    const livekitUrl = process.env.LIVEKIT_URL ?? 'wss://rtc.tour360.example.com';

    const publisherToken = this.signLiveKitToken({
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
      mediamtx: {
        streamPath: streamSession.mediamtxStreamPath,
        streamPublishKey: streamSession.streamPublishKey,
        rtmpIngestUrl: `${rtmpBase}/${streamSession.mediamtxStreamPath}?key=${streamSession.streamPublishKey}`,
        srtIngestUrl: `${srtBase}?streamid=publish:${streamSession.mediamtxStreamPath}::key=${streamSession.streamPublishKey}`,
        hlsPlaybackUrl: streamSession.hlsPlaybackUrl,
      },
      livekit: {
        url: livekitUrl,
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
    const session = await this.prisma.tourSession.findUnique({
      where: { id: sessionId },
      include: { streamSession: true },
    });

    if (!session) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Tour session not found',
      });
    }

    this.assertBranchScope(principal, session.branchId);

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

    return {
      tourSessionId: updated.id,
      status: updated.status,
      streamStatus,
      endedAtUtc: now.toISOString(),
    };
  }

  async joinSession(
    sessionId: string,
    principal: AuthenticatedPrincipal,
    body?: { handoffCode?: string },
  ) {
    const session = await this.prisma.tourSession.findUnique({
      where: { id: sessionId },
      include: {
        streamSession: true,
        destination: { select: { id: true, name: true, slug: true, country: true } },
        tourPackage: {
          include: {
            hotspots: {
              orderBy: { createdAtUtc: 'asc' },
            },
          },
        },
      },
    });

    if (!session) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Tour session not found',
      });
    }

    await this.assertSessionViewerAuthorized(session, principal, body?.handoffCode);

    const hlsBase = (
      process.env.MEDIA_HLS_BASE_URL ?? 'https://cdn.tour360.example.com/hls'
    ).replace(/\/$/, '');
    const hlsPlaybackUrl =
      session.streamSession?.hlsPlaybackUrl ?? `${hlsBase}/live/${session.id}/index.m3u8`;
    const livekitRoomName = session.streamSession?.livekitRoomName ?? `tour-room-${session.id}`;
    const streamTopology = session.streamSession?.streamTopology ?? 'dual_stream';
    const livekitUrl = process.env.LIVEKIT_URL ?? 'wss://rtc.tour360.example.com';

    const subscriberToken = this.signLiveKitToken({
      roomName: livekitRoomName,
      identity: principal.userId,
      name: principal.email ?? 'Guest Explorer',
      canPublish: false,
      canSubscribe: true,
    });

    const stereoLayout = await this.resolveStereoLayout(session.tourPackageId);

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
      streamTopology,
      stereoLayout,
      hlsPlaybackUrl,
      livekit: {
        url: livekitUrl,
        roomName: livekitRoomName,
        subscriberToken,
      },
      socketNamespace: '/realtime',
      hotspots: session.tourPackage.hotspots,
    };
  }

  async createVrHandoff(sessionId: string, principal: AuthenticatedPrincipal) {
    const session = await this.prisma.tourSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Tour session not found',
      });
    }

    await this.assertSessionViewerAuthorized(session, principal);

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
    const session = await this.prisma.tourSession.findUnique({
      where: { id: sessionId },
      select: { id: true, branchId: true, capacityTotal: true, capacityBooked: true },
    });

    if (!session) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Tour session not found',
      });
    }

    if (principal.userType !== 'customer') {
      this.assertBranchScope(principal, session.branchId);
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
    const session = await this.prisma.tourSession.findUnique({
      where: { id: sessionId },
      include: {
        streamSession: true,
        tourPackage: {
          include: {
            hotspots: { orderBy: { createdAtUtc: 'asc' } },
          },
        },
      },
    });

    if (!session) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Tour session not found',
      });
    }

    await this.assertSessionViewerAuthorized(session, principal);

    let recordedManifest: string | null = null;
    if (session.streamSession?.recordingAssetId) {
      const asset = await this.prisma.mediaAsset.findUnique({
        where: { id: session.streamSession.recordingAssetId },
        select: { hlsManifestUrl: true, cdnUrl: true },
      });
      recordedManifest = asset?.hlsManifestUrl ?? asset?.cdnUrl ?? null;
    }

    const stereoLayout = await this.resolveStereoLayout(session.tourPackageId);

    return {
      tourSessionId: session.id,
      status: session.status,
      streamTopology: session.streamSession?.streamTopology ?? 'dual_stream',
      hlsPlaybackUrl: recordedManifest ?? session.streamSession?.hlsPlaybackUrl ?? null,
      stereoLayout,
      hotspots: session.tourPackage.hotspots,
    };
  }

  async createHotspot(input: {
    tourPackageId: string;
    mediaAssetId?: string;
    pitch: number;
    yaw: number;
    worldX?: number;
    worldY?: number;
    worldZ?: number;
    timestampSec?: number;
    title: string;
    description: string;
    linkedMediaUrl?: string;
    historicalFact?: string;
  }) {
    const tourPackage = await this.prisma.tourPackage.findUnique({
      where: { id: input.tourPackageId },
      select: { id: true },
    });

    if (!tourPackage) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Tour package not found',
      });
    }

    return this.prisma.hotspot.create({
      data: {
        tourPackageId: input.tourPackageId,
        mediaAssetId: input.mediaAssetId,
        pitch: input.pitch,
        yaw: input.yaw,
        worldX: input.worldX,
        worldY: input.worldY,
        worldZ: input.worldZ,
        timestampSec: input.timestampSec,
        title: input.title,
        description: input.description,
        linkedMediaUrl: input.linkedMediaUrl,
        historicalFact: input.historicalFact,
      },
    });
  }

  async listHotspots() { return this.prisma.hotspot.findMany({ include: { tourPackage: { select: { id: true, title: true, destination: { select: { id: true, name: true } } } } }, orderBy: { createdAtUtc: 'desc' }, take: 500 }); }

  async updateHotspot(id: string, body: Record<string, unknown>) {
    const allowed = ['mediaAssetId', 'pitch', 'yaw', 'worldX', 'worldY', 'worldZ', 'timestampSec', 'title', 'description', 'linkedMediaUrl', 'historicalFact'] as const;
    const data: Record<string, unknown> = {};
    for (const key of allowed) if (body[key] !== undefined) data[key] = body[key];
    return this.prisma.hotspot.update({ where: { id }, data: data as any });
  }

  async deleteHotspot(id: string) { return this.prisma.hotspot.delete({ where: { id } }); }

  async triggerHotspotSpotlight(
    sessionId: string,
    principal: AuthenticatedPrincipal,
    body: {
      hotspotId: string;
      title: string;
      description?: string;
      historicalFact?: string | null;
      pitch?: number;
      yaw?: number;
    },
  ) {
    const session = await this.prisma.tourSession.findUnique({
      where: { id: sessionId },
      select: { id: true, branchId: true },
    });

    if (!session) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Tour session not found',
      });
    }

    this.assertBranchScope(principal, session.branchId);

    const payload = {
      sessionId: session.id,
      hotspotId: body.hotspotId,
      title: body.title,
      description: body.description ?? '',
      historicalFact: body.historicalFact ?? null,
      pitch: body.pitch ?? 0,
      yaw: body.yaw ?? 0,
      triggeredByUserId: principal.userId,
      triggeredAtUtc: new Date().toISOString(),
    };
    this.gateway.emitHotspotTrigger(session.id, payload);
    return { broadcast: true, ...payload };
  }

  async validateStreamKey(input: {
    path?: string;
    action?: string;
    query?: string;
    password?: string;
  }) {
    const action = (input.action ?? 'publish').toLowerCase();
    if (action === 'read' || action === 'playback') {
      return { ok: true, action };
    }

    const rawPath = (input.path ?? '').replace(/^\/+/, '');
    const params = new URLSearchParams(input.query ?? '');
    const key = params.get('key') ?? input.password ?? '';

    if (!rawPath || !key) {
      throw new UnauthorizedException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Missing stream path or publish key',
      });
    }

    const stream = await this.prisma.streamSession.findFirst({
      where: {
        mediamtxStreamPath: rawPath,
        streamPublishKey: key,
      },
    });

    if (!stream || stream.status === 'ended') {
      throw new UnauthorizedException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Invalid or expired MediaMTX publish key',
      });
    }

    return { ok: true, tourSessionId: stream.tourSessionId };
  }

  private assertBranchScope(principal: AuthenticatedPrincipal, branchId: string) {
    const scope = principal.resolved.orgScope;
    if (!scope || scope.level === 'global') return;
    if (scope.branchId !== branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Session belongs to a different branch',
      });
    }
  }

  private async assertSessionViewerAuthorized(
    session: { id: string; branchId: string },
    principal: AuthenticatedPrincipal,
    handoffCode?: string,
  ) {
    if (principal.userType !== 'customer') {
      this.assertBranchScope(principal, session.branchId);
      return;
    }

    if (handoffCode) {
      const raw = await this.redis.get(`vr_handoff:${handoffCode}`);
      if (raw) {
        const parsed = JSON.parse(raw) as { sessionId: string; userId: string };
        if (parsed.sessionId === session.id && parsed.userId === principal.userId) {
          return;
        }
      }
    }

    const booking = await this.prisma.booking.findFirst({
      where: {
        tourSessionId: session.id,
        customerId: principal.userId,
        status: { in: ['confirmed', 'in_progress', 'completed'] },
      },
      select: { id: true },
    });

    if (!booking) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Confirmed booking is required to join or play back this session',
      });
    }
  }

  private async resolveStereoLayout(
    tourPackageId: string,
  ): Promise<'mono' | 'top_bottom' | 'side_by_side'> {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: {
        ownerType: 'tour_package',
        ownerId: tourPackageId,
        assetType: { in: ['video_360', 'video_2d'] },
      },
      select: { stereoLayout: true },
      orderBy: { createdAtUtc: 'desc' },
    });

    if (asset?.stereoLayout === 'top_bottom' || asset?.stereoLayout === 'side_by_side') {
      return asset.stereoLayout;
    }
    return 'mono';
  }
}
