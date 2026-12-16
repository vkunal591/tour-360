import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { RedisService } from '../../../core/cache/redis.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../../core/database/prisma.service';
import { ValidateStreamKeyInput } from '../streaming.model';

@Injectable()
export class StreamAuthHelperService extends BaseService {
  constructor(
    prisma: PrismaService,
    private readonly redis: RedisService,
  ) {
    super(prisma, prisma.tourSession, 'Tour session');
  }

  async assertSessionViewerAuthorized(
    session: { id: string; branchId: string },
    principal: AuthenticatedPrincipal,
    handoffCode?: string,
  ) {
    if (principal.userType !== 'customer') {
      this.assertBranchScope(principal, session.branchId, 'Session belongs to a different branch');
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

  async resolveStereoLayout(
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

  async validateStreamKey(input: ValidateStreamKeyInput) {
    const action = (input.action ?? 'publish').toLowerCase();
    if (action === 'read' || action === 'playback') return { ok: true, action };

    const rawPath = (input.path ?? '').replace(/^\/+/, '');
    const key = new URLSearchParams(input.query ?? '').get('key') ?? input.password ?? '';
    if (!rawPath || !key) {
      throw new UnauthorizedException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Missing stream path or publish key',
      });
    }

    const stream = await this.prisma.streamSession.findFirst({
      where: { mediamtxStreamPath: rawPath, streamPublishKey: key },
    });
    if (!stream || stream.status === 'ended') {
      throw new UnauthorizedException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Invalid or expired MediaMTX publish key',
      });
    }
    return { ok: true, tourSessionId: stream.tourSessionId };
  }
}
