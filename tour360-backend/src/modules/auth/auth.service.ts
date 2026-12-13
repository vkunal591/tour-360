import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import {
  ERROR_CODES,
  LoginFormValues,
  RegisterFormValues,
  registerSchema,
} from '@tour360/shared-contracts';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { assertSiteFeatureEnabled } from '../../common/site-capabilities';
import { PermissionResolutionService } from '../rbac/permission-resolution.service';

const REFRESH_TTL_SEC = 30 * 24 * 60 * 60;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly jwtService: JwtService,
    private readonly permissionResolution: PermissionResolutionService,
  ) {}

  private refreshKey(tokenId: string) {
    return `refresh:${tokenId}`;
  }

  private async issueSession(user: {
    id: string;
    email: string | null;
    phone: string | null;
    fullName: string;
    avatarUrl: string | null;
    userType: 'customer' | 'staff' | 'guide';
    preferredLanguage: string;
    preferredCurrency: string;
  }) {
    const accessToken = await this.jwtService.signAsync(
      { sub: user.id, email: user.email, userType: user.userType },
      {
        secret: process.env.JWT_ACCESS_SECRET ?? 'dev_access_secret',
        expiresIn: '15m',
      },
    );

    const tokenId = crypto.randomUUID();
    const refreshToken = await this.jwtService.signAsync(
      { sub: user.id, jti: tokenId, userType: user.userType },
      {
        secret: process.env.JWT_REFRESH_SECRET ?? 'dev_refresh_secret',
        expiresIn: '30d',
      },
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

  async registerCustomer(input: RegisterFormValues) {
    await assertSiteFeatureEnabled(this.prisma, 'customerAccounts');
    const parsed = registerSchema.safeParse(input);
    if (!parsed.success) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Validation failed',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
    }

    const existing = await this.prisma.customer.findUnique({
      where: { email: parsed.data.email },
    });
    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Email is already registered',
      });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const created = await this.prisma.customer.create({
      data: {
        email: parsed.data.email,
        phone: parsed.data.phone || null,
        fullName: parsed.data.fullName,
        passwordHash,
        preferredLanguage: parsed.data.preferredLanguage,
        preferredCurrency: parsed.data.preferredCurrency,
      },
    });

    return this.issueSession({ ...created, userType: 'customer' });
  }

  private async findActorByEmail(
    email: string,
    portal?: 'web' | 'admin' | 'guide',
  ): Promise<{
    id: string;
    email: string | null;
    phone: string | null;
    fullName: string;
    avatarUrl: string | null;
    passwordHash: string | null;
    status: string;
    userType: 'customer' | 'staff' | 'guide';
    preferredLanguage: string;
    preferredCurrency: string;
  } | null> {
    if (portal === 'admin') {
      const staff = await this.prisma.adminStaff.findUnique({ where: { email } });
      if (staff) {
        return { ...staff, preferredCurrency: 'USD', userType: 'staff' };
      }
      const guide = await this.prisma.guide.findUnique({ where: { email } });
      if (guide) {
        return { ...guide, preferredCurrency: 'USD', userType: 'guide' };
      }
      return null;
    }

    if (portal === 'guide') {
      const guide = await this.prisma.guide.findUnique({ where: { email } });
      return guide ? { ...guide, preferredCurrency: 'USD', userType: 'guide' } : null;
    }

    const customer = await this.prisma.customer.findUnique({ where: { email } });
    return customer ? { ...customer, userType: 'customer' } : null;
  }

  async login(input: LoginFormValues & { portal?: 'web' | 'admin' | 'guide' }) {
    const user = await this.findActorByEmail(input.email, input.portal);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException({
        code: ERROR_CODES.AUTH_INVALID_CREDENTIALS,
        message: 'Invalid email or password',
      });
    }

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid || user.status !== 'active') {
      throw new UnauthorizedException({
        code: ERROR_CODES.AUTH_INVALID_CREDENTIALS,
        message: 'Invalid email or password',
      });
    }

    return this.issueSession(user);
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
        const parsed = JSON.parse(storedRaw) as {
          id: string;
          userType: 'customer' | 'staff' | 'guide';
        };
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

      let actor: Parameters<AuthService['issueSession']>[0] | null = null;
      if (storedType === 'staff') {
        const staff = await this.prisma.adminStaff.findUnique({ where: { id: decoded.sub } });
        if (staff && staff.status === 'active') {
          actor = { ...staff, preferredCurrency: 'USD', userType: 'staff' };
        }
      } else if (storedType === 'guide') {
        const guide = await this.prisma.guide.findUnique({ where: { id: decoded.sub } });
        if (guide && guide.status === 'active') {
          actor = { ...guide, preferredCurrency: 'USD', userType: 'guide' };
        }
      } else {
        const customer = await this.prisma.customer.findUnique({ where: { id: decoded.sub } });
        if (customer && customer.status === 'active') actor = { ...customer, userType: 'customer' };
      }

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
