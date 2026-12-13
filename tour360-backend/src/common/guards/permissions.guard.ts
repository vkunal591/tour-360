import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ERROR_CODES, PermissionKey } from '@tour360/shared-contracts';
import {
  AuthenticatedPrincipal,
  IS_PUBLIC_KEY,
  REQUIRED_PERMISSIONS_KEY,
} from '../decorators/auth.decorators';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const required = this.reflector.getAllAndOverride<PermissionKey[]>(
      REQUIRED_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required || required.length === 0) return true;

    const req = context.switchToHttp().getRequest();
    const user = req.user as AuthenticatedPrincipal | undefined;
    const held = user?.resolved?.permissions ?? [];

    const hasAll = required.every((perm) => held.includes(perm));
    if (!hasAll) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_PERMISSION,
        message: `Missing required permissions: ${required.join(', ')}`,
      });
    }
    return true;
  }
}
