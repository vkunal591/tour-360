import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ERROR_CODES, PERMISSIONS } from '@tour360/shared-contracts';
import { OwnershipTypeGuard } from '../src/core/common/guards/ownership-type.guard';
import { PermissionsGuard } from '../src/core/common/guards/permissions.guard';
import { AdminRbacService } from '../src/modules/rbac/admin-rbac.service';

function makeContext(user: unknown): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('Tour360 RBAC & OwnershipType Guards', () => {
  it('PermissionsGuard denies missing permissions with FORBIDDEN_PERMISSION', () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValueOnce([PERMISSIONS.DESTINATION_APPROVE]),
    } as unknown as Reflector;

    const guard = new PermissionsGuard(reflector);
    const ctx = makeContext({
      userId: 'u1',
      resolved: { permissions: [PERMISSIONS.BRANCH_READ] },
    });

    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('PermissionsGuard allows matching capabilities', () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValueOnce([PERMISSIONS.DESTINATION_APPROVE]),
    } as unknown as Reflector;

    const guard = new PermissionsGuard(reflector);
    const ctx = makeContext({
      userId: 'u1',
      resolved: { permissions: [PERMISSIONS.DESTINATION_APPROVE] },
    });

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('OwnershipTypeGuard blocks franchise from company_owned creation routes', () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValueOnce('company_owned'),
    } as unknown as Reflector;

    const guard = new OwnershipTypeGuard(reflector);
    const ctx = makeContext({
      userId: 'u2',
      resolved: { orgScope: { ownershipType: 'franchise' } },
    });

    try {
      guard.canActivate(ctx);
      fail('Expected ForbiddenException');
    } catch (err) {
      expect(err).toBeInstanceOf(ForbiddenException);
      expect((err as ForbiddenException).getResponse()).toMatchObject({
        code: ERROR_CODES.FORBIDDEN_FRANCHISE_CREATION,
      });
    }
  });

  it('OwnershipTypeGuard permits company_owned branches', () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValueOnce('company_owned'),
    } as unknown as Reflector;

    const guard = new OwnershipTypeGuard(reflector);
    const ctx = makeContext({
      userId: 'u3',
      resolved: { orgScope: { ownershipType: 'company_owned' } },
    });

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('AdminRbacService protects system roles from deletion and invalidates cache on updates', async () => {
    const mockPrisma: any = {
      role: {
        findUnique: jest.fn().mockResolvedValue({ id: 'r-sys', isSystem: true }),
      },
      permission: { findMany: jest.fn().mockResolvedValue([]) },
      $transaction: jest.fn(async (fn: any) => fn({
        rolePermission: { deleteMany: jest.fn(), createMany: jest.fn() },
      })),
    };
    const mockPermRes: any = { invalidateUsersByRole: jest.fn() };
    const service = new AdminRbacService(mockPrisma, mockPermRes);

    await expect(service.deleteRole('r-sys')).rejects.toThrow(ForbiddenException);

    mockPrisma.role.findUnique.mockResolvedValueOnce({ id: 'r-custom', isSystem: false });
    await service.updateRolePermissions('r-custom', { permissions: [PERMISSIONS.BRANCH_READ] });
    expect(mockPermRes.invalidateUsersByRole).toHaveBeenCalledWith('r-custom');
  });
});
