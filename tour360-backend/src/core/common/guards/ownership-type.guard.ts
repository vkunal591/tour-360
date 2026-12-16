import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ERROR_CODES, OwnershipType } from '@tour360/shared-contracts';
import {
  AuthenticatedPrincipal,
  IS_PUBLIC_KEY,
  REQUIRED_OWNERSHIP_KEY,
} from '../decorators/auth.decorators';

@Injectable()
export class OwnershipTypeGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const requiredOwnership = this.reflector.getAllAndOverride<OwnershipType>(
      REQUIRED_OWNERSHIP_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredOwnership) return true;

    const req = context.switchToHttp().getRequest();
    const user = req.user as AuthenticatedPrincipal | undefined;
    const actualOwnership = user?.resolved?.orgScope?.ownershipType;

    if (actualOwnership !== requiredOwnership) {
      throw new ForbiddenException({
        code:
          actualOwnership === 'franchise'
            ? ERROR_CODES.FORBIDDEN_FRANCHISE_CREATION
            : ERROR_CODES.FORBIDDEN_SCOPE,
        message: `Operation restricted to ${requiredOwnership} branches`,
      });
    }
    return true;
  }
}
