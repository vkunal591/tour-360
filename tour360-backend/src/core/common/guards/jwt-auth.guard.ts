import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { IS_PUBLIC_KEY } from '../decorators/auth.decorators';
import { PermissionResolutionService } from '../../../modules/rbac/helpers/permission-resolution.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly permissionResolution: PermissionResolutionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest();
    const authHeader = req.headers.authorization as string | undefined;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException({
        code: ERROR_CODES.AUTH_TOKEN_EXPIRED,
        message: 'Missing bearer access token',
      });
    }

    const token = authHeader.slice(7).trim();
    try {
      const payload = await this.jwtService.verifyAsync<{
        sub: string;
        email: string | null;
        userType: 'customer' | 'staff' | 'guide';
      }>(token, {
        secret: process.env.JWT_ACCESS_SECRET ?? 'dev_access_secret',
      });

      const resolved = await this.permissionResolution.resolveForActor(
        payload.sub,
        payload.userType,
      );
      req.user = {
        userId: payload.sub,
        email: payload.email,
        userType: payload.userType,
        resolved,
      };
      return true;
    } catch {
      throw new UnauthorizedException({
        code: ERROR_CODES.AUTH_TOKEN_EXPIRED,
        message: 'Invalid or expired access token',
      });
    }
  }
}
