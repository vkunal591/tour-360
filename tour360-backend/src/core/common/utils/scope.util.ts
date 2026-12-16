import { ForbiddenException } from '@nestjs/common';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { AuthenticatedPrincipal } from '../decorators/auth.decorators';

export function isGlobalScope(principal: AuthenticatedPrincipal): boolean {
  const scope = principal.resolved.orgScope;
  return !scope || scope.level === 'global';
}

export function assertBranchScope(
  principal: AuthenticatedPrincipal,
  branchId: string,
  message = 'Resource belongs to a different branch',
): void {
  if (isGlobalScope(principal)) return;
  if (principal.resolved.orgScope?.branchId !== branchId) {
    throw new ForbiddenException({
      code: ERROR_CODES.FORBIDDEN_SCOPE,
      message,
    });
  }
}

export function requireBranchScopeId(
  principal: AuthenticatedPrincipal,
  message = 'Branch scope is required for this operation',
): string {
  const branchId = principal.resolved.orgScope?.branchId;
  if (!branchId) {
    throw new ForbiddenException({
      code: ERROR_CODES.FORBIDDEN_SCOPE,
      message,
    });
  }
  return branchId;
}
