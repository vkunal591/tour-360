import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { requireBranchScopeId } from '../../../core/common/utils/scope.util';
import { PrismaService } from '../../../core/database/prisma.service';
import { AllocateInventoryInput, UpdateBranchInventoryInput } from '../marketplace.model';
import {
  allocateInventorySchema,
  updateBranchInventorySchema,
} from '../marketplace.schema';

@Injectable()
export class InventoryService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.branchInventory, 'Branch inventory record');
  }

  async allocateBranchInventory(body: AllocateInventoryInput) {
    const data = this.parse(
      allocateInventorySchema,
      body,
      'allocatedQty must be non-negative',
    );
    const variantId = data.variantId || 'default';
    const existing = await this.prisma.branchInventory.findUnique({
      where: {
        branchId_productId_variantId: {
          branchId: data.branchId,
          productId: data.productId,
          variantId,
        },
      },
    });

    if (!existing) {
      return this.prisma.branchInventory.create({
        data: {
          branchId: data.branchId,
          productId: data.productId,
          variantId,
          allocatedQty: data.allocatedQty,
          reservedQty: 0,
          availableQty: data.allocatedQty,
          fulfilmentCountries: data.fulfilmentCountries ?? ['IN', 'US'],
        },
      });
    }

    const nextAvailable = Math.max(0, data.allocatedQty - existing.reservedQty);
    return this.prisma.branchInventory.update({
      where: { id: existing.id },
      data: {
        allocatedQty: data.allocatedQty,
        availableQty: nextAvailable,
        ...(data.fulfilmentCountries ? { fulfilmentCountries: data.fulfilmentCountries } : {}),
      },
    });
  }

  async listBranchInventory(principal: AuthenticatedPrincipal) {
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
    const rows = await this.prisma.branchInventory.findMany({
      where: { branchId },
      include: {
        product: {
          select: {
            id: true,
            sku: true,
            title: true,
            basePriceMinor: true,
            baseCurrency: true,
            approvalStatus: true,
          },
        },
      },
      orderBy: { updatedAtUtc: 'desc' },
    });

    return rows.map((inv) => ({
      ...inv,
      product: { ...inv.product, basePriceMinor: Number(inv.product.basePriceMinor) },
    }));
  }

  async updateBranchInventory(
    inventoryId: string,
    principal: AuthenticatedPrincipal,
    body: UpdateBranchInventoryInput,
  ) {
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
    const data = this.parse(
      updateBranchInventorySchema,
      body,
      'Invalid branch inventory update payload',
    );
    const existing = await this.findByIdOrThrow(inventoryId, {
      notFoundMessage: 'Branch inventory record not found',
    });
    if (existing.branchId !== branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Inventory belongs to a different branch',
      });
    }

    const nextAllocated = data.allocatedQty ?? existing.allocatedQty;
    if (nextAllocated < existing.reservedQty) {
      throw new ConflictException({
        code: ERROR_CODES.OUT_OF_STOCK,
        message: 'Allocated stock cannot drop below reserved quantity',
      });
    }

    return this.prisma.branchInventory.update({
      where: { id: inventoryId },
      data: {
        allocatedQty: nextAllocated,
        availableQty: nextAllocated - existing.reservedQty,
        ...(data.fulfilmentCountries ? { fulfilmentCountries: data.fulfilmentCountries } : {}),
      },
    });
  }
}
