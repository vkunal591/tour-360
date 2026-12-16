import {
  ConflictException,
  Injectable,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import {
  ERROR_CODES,
  RegisterFormValues,
  registerSchema,
} from '@tour360/shared-contracts';
import { BaseService } from '../../core/base/base.service';
import { RedisService } from '../../core/cache/redis.service';
import { assertSiteFeatureEnabled } from '../../core/common/utils/site-capabilities';
import { PrismaService } from '../../core/database/prisma.service';
import { PermissionResolutionService } from '../rbac/helpers/permission-resolution.service';
import { AuthTokenService } from './helpers/auth-token.service';
import { AuthPortal, LoginInput, StoredActorWithAuth } from './auth.model';
import { loginInputSchema } from './auth.schema';

@Injectable()
export class AuthService extends BaseService {
  private readonly tokens: AuthTokenService;

  constructor(
    prisma: PrismaService,
    redis: RedisService,
    jwtService: JwtService,
    permissionResolution: PermissionResolutionService,
    @Optional() tokens?: AuthTokenService,
  ) {
    super(prisma, prisma.customer, 'Customer');
    this.tokens =
      tokens ?? new AuthTokenService(prisma, redis, jwtService, permissionResolution);
  }

  async registerCustomer(input: RegisterFormValues) {
    await assertSiteFeatureEnabled(this.prisma, 'customerAccounts');
    const data = this.parse(registerSchema, input, 'Validation failed');

    const existing = await this.prisma.customer.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Email is already registered',
      });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const created = await this.prisma.customer.create({
      data: {
        email: data.email,
        phone: data.phone || null,
        fullName: data.fullName,
        passwordHash,
        preferredLanguage: data.preferredLanguage,
        preferredCurrency: data.preferredCurrency,
      },
    });

    return this.tokens.issueSession({ ...created, userType: 'customer' });
  }

  private async findActorByEmail(
    email: string,
    portal?: AuthPortal,
  ): Promise<StoredActorWithAuth | null> {
    if (portal === 'admin') {
      const staff = await this.prisma.adminStaff.findUnique({ where: { email } });
      if (staff) return { ...staff, preferredCurrency: 'USD', userType: 'staff' };
      const guide = await this.prisma.guide.findUnique({ where: { email } });
      return guide ? { ...guide, preferredCurrency: 'USD', userType: 'guide' } : null;
    }

    if (portal === 'guide') {
      const guide = await this.prisma.guide.findUnique({ where: { email } });
      return guide ? { ...guide, preferredCurrency: 'USD', userType: 'guide' } : null;
    }

    const customer = await this.prisma.customer.findUnique({ where: { email } });
    return customer ? { ...customer, userType: 'customer' } : null;
  }

  async login(input: LoginInput) {
    const data = this.parse(loginInputSchema, input, 'Invalid login payload');
    const user = await this.findActorByEmail(data.email.toLowerCase(), data.portal);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException({
        code: ERROR_CODES.AUTH_INVALID_CREDENTIALS,
        message: 'Invalid email or password',
      });
    }

    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid || user.status !== 'active') {
      throw new UnauthorizedException({
        code: ERROR_CODES.AUTH_INVALID_CREDENTIALS,
        message: 'Invalid email or password',
      });
    }

    return this.tokens.issueSession(user);
  }

  refresh(refreshToken: string) {
    return this.tokens.refresh(refreshToken);
  }

  logout(refreshToken?: string) {
    return this.tokens.logout(refreshToken);
  }
}
