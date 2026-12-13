import { Injectable } from '@nestjs/common';
import { PERMISSIONS } from '@tour360/shared-contracts';
import type { PermissionKey, ResolvedAuthPermissions } from '@tour360/shared-contracts';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';

const PERM_CACHE_TTL_SEC = 300;
export type ActorType = 'customer' | 'staff' | 'guide';

@Injectable()
export class PermissionResolutionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  private cacheKey(actorId: string, userType: ActorType = 'staff') {
    return `perm:${userType}:${actorId}`;
  }

  async resolveForUser(userId: string): Promise<ResolvedAuthPermissions> {
    return this.resolveForActor(userId, 'staff');
  }

  async resolveForActor(
    actorId: string,
    userType: ActorType = 'staff',
  ): Promise<ResolvedAuthPermissions> {
    const key = this.cacheKey(actorId, userType);
    const cached = await this.redis.get(key);
    if (cached) {
      return JSON.parse(cached) as ResolvedAuthPermissions;
    }

    let resolved: ResolvedAuthPermissions;

    if (userType === 'customer') {
      await this.prisma.customer.findUnique({
        where: { id: actorId },
        select: { id: true },
      });
      resolved = { roles: [], permissions: [], orgScope: null };
    } else if (userType === 'guide') {
      const guide = await this.prisma.guide.findUnique({
        where: { id: actorId },
        include: {
          branch: {
            select: {
              id: true,
              ownershipType: true,
              countryId: true,
              stateId: true,
              cityId: true,
            },
          },
        },
      });

      if (!guide || guide.status !== 'active') {
        resolved = { roles: [], permissions: [], orgScope: null };
      } else {
        resolved = {
          roles: [
            {
              id: guide.id,
              slug: 'tour_guide',
              name: 'Tour Guide',
              scopeLevel: 'branch',
              isSystem: false,
            },
          ],
          permissions:
            guide.verificationStatus === 'verified'
              ? [
                  PERMISSIONS.SESSION_OPERATE,
                  PERMISSIONS.BOOKING_READ,
                  PERMISSIONS.SCHEDULE_MANAGE,
                ]
              : [],
          orgScope: {
            level: 'branch',
            countryId: guide.branch.countryId,
            stateId: guide.branch.stateId,
            cityId: guide.branch.cityId,
            branchId: guide.branchId,
            ownershipType: guide.branch.ownershipType,
          },
        };
      }
    } else {
      const staff = await this.prisma.adminStaff.findUnique({
        where: { id: actorId },
        include: {
          branch: { select: { id: true, ownershipType: true } },
          staffRoles: {
            include: {
              role: {
                include: {
                  rolePermissions: {
                    include: { permission: true },
                  },
                },
              },
            },
          },
        },
      });

      if (!staff) {
        return { roles: [], permissions: [], orgScope: null };
      }

      const roles = staff.staffRoles.map((sr) => ({
        id: sr.role.id,
        slug: sr.role.slug,
        name: sr.role.name,
        scopeLevel: sr.role.scopeLevel,
        isSystem: sr.role.isSystem,
      }));

      const permSet = new Set<PermissionKey>();
      for (const sr of staff.staffRoles) {
        for (const rp of sr.role.rolePermissions) {
          permSet.add(rp.permission.key as PermissionKey);
        }
      }

      resolved = {
        roles,
        permissions: Array.from(permSet),
        orgScope: {
          level: staff.orgScopeLevel,
          countryId: staff.countryId,
          stateId: staff.stateId,
          cityId: staff.cityId,
          branchId: staff.branchId,
          ownershipType: staff.branch?.ownershipType ?? null,
        },
      };
    }

    await this.redis.set(key, JSON.stringify(resolved), PERM_CACHE_TTL_SEC);
    return resolved;
  }

  async invalidateUser(actorId: string, userType: ActorType = 'staff'): Promise<void> {
    await this.redis.del(this.cacheKey(actorId, userType));
  }

  async invalidateUsersByRole(roleId: string): Promise<void> {
    const assignments = await this.prisma.staffRole.findMany({
      where: { roleId },
      select: { staffId: true },
    });
    if (assignments.length === 0) return;
    await this.redis.del(...assignments.map((a) => this.cacheKey(a.staffId, 'staff')));
  }
}
