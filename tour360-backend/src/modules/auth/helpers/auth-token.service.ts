import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as crypto from 'crypto';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { RedisService } from '../../../core/cache/redis.service';
import { PrismaService } from '../../../core/database/prisma.service';
import { PermissionResolutionService } from '../../rbac/helpers/permission-resolution.service';
import { SessionActor } from '../auth.model';

const REFRESH_TTL_SEC = 30 * 24 * 60 * 60;

@Injectable()
export class AuthTokenService extends BaseService {
  constructor(
    prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly jwtService: JwtService,
    private readonly permissionResolution: PermissionResolutionService,
  ) {
    super(prisma, undefined, 'Session');
  }

  private refreshKey(tokenId: string) {
    return `refresh:${tokenId}`;
  }

  async issueSession(user: SessionActor) {
    const accessToken = await this.jwtService.signAsync(
      { sub: user.id, email: user.email, userType: user.userType },
      { secret: process.env.JWT_ACCESS_SECRET ?? 'dev_access_secret', expiresIn: '15m' },
    );

    const tokenId = crypto.randomUUID();
    const refreshToken = await this.jwtService.signAsync(
      { sub: user.id, jti: tokenId, userType: user.userType },
      { secret: process.env.JWT_REFRESH_SECRET ?? 'dev_refresh_secret', expiresIn: '30d' },
    );

    await this.redis.set(
      this.refreshKey(tokenId),
      JSON.stringify({ id: user.id, userType: user.userType }),
      REFRESH_TTL_SEC,
    );
    const resolvedPermissions = await this.permissionResolution.resolveForActor(
      user.id,
      user.userType,
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        userType: user.userType,
        preferredLanguage: user.preferredLanguage,
        preferredCurrency: user.preferredCurrency,
      },
      accessToken,
      refreshToken,
      resolvedPermissions,
    };
  }

  async refresh(refreshToken: string) {
    try {
      const decoded = await this.jwtService.verifyAsync<{
        sub: string;
        jti: string;
        userType?: 'customer' | 'staff' | 'guide';
      }>(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET ?? 'dev_refresh_secret',
      });
      const storedRaw = await this.redis.get(this.refreshKey(decoded.jti));
      if (!storedRaw) {
        throw new UnauthorizedException({
          code: ERROR_CODES.AUTH_TOKEN_EXPIRED,
          message: 'Refresh token revoked or expired',
        });
      }

      let storedId = storedRaw;
      let storedType: 'customer' | 'staff' | 'guide' = decoded.userType ?? 'customer';
      if (storedRaw.startsWith('{')) {
        const parsed = JSON.parse(storedRaw) as { id: string; userType: 'customer' | 'staff' | 'guide' };
        storedId = parsed.id;
        storedType = parsed.userType;
      }
      if (storedId !== decoded.sub) {
        throw new UnauthorizedException({
          code: ERROR_CODES.AUTH_TOKEN_EXPIRED,
          message: 'Refresh token revoked or expired',
        });
      }

      await this.redis.del(this.refreshKey(decoded.jti));
      const actor = await this.findActiveActorById(decoded.sub, storedType);
      if (!actor) {
        throw new UnauthorizedException({
          code: ERROR_CODES.AUTH_TOKEN_EXPIRED,
          message: 'User no longer exists',
        });
      }
      return this.issueSession(actor);
    } catch {
      throw new UnauthorizedException({
        code: ERROR_CODES.AUTH_TOKEN_EXPIRED,
        message: 'Invalid refresh token',
      });
    }
  }

  private async findActiveActorById(
    id: string,
    userType: 'customer' | 'staff' | 'guide',
  ): Promise<SessionActor | null> {
    if (userType === 'staff') {
      const staff = await this.prisma.adminStaff.findUnique({ where: { id } });
      return staff && staff.status === 'active'
        ? { ...staff, preferredCurrency: 'USD', userType: 'staff' }
        : null;
    }
    if (userType === 'guide') {
      const guide = await this.prisma.guide.findUnique({ where: { id } });
      return guide && guide.status === 'active'
        ? { ...guide, preferredCurrency: 'USD', userType: 'guide' }
        : null;
    }
    const customer = await this.prisma.customer.findUnique({ where: { id } });
    return customer && customer.status === 'active'
      ? { ...customer, userType: 'customer' }
      : null;
  }

  async logout(refreshToken?: string) {
    if (!refreshToken) return { loggedOut: true };
    try {
      const decoded = await this.jwtService.verifyAsync<{ jti: string }>(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET ?? 'dev_refresh_secret',
      });
      await this.redis.del(this.refreshKey(decoded.jti));
    } catch {
      // ignore invalid token on logout
    }
    return { loggedOut: true };
  }
}
