import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { OwnershipType, PermissionKey, ResolvedAuthPermissions } from '@tour360/shared-contracts';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const REQUIRED_PERMISSIONS_KEY = 'requiredPermissions';
export const RequirePermissions = (...permissions: PermissionKey[]) =>
  SetMetadata(REQUIRED_PERMISSIONS_KEY, permissions);

export const REQUIRED_OWNERSHIP_KEY = 'requiredOwnershipType';
export const RequireBranchOwnership = (ownershipType: OwnershipType) =>
  SetMetadata(REQUIRED_OWNERSHIP_KEY, ownershipType);

export interface AuthenticatedPrincipal {
  userId: string;
  email: string | null;
  userType: 'customer' | 'staff' | 'guide';
  resolved: ResolvedAuthPermissions;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedPrincipal => {
    const req = ctx.switchToHttp().getRequest();
    return req.user;
  },
);
