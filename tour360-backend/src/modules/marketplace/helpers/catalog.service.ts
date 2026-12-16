import { Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, Prisma } from '@prisma/client';
import * as crypto from 'crypto';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { requireBranchScopeId } from '../../../core/common/utils/scope.util';
import { assertSiteFeatureEnabled } from '../../../core/common/utils/site-capabilities';
import { PrismaService } from '../../../core/database/prisma.service';
import { serializeProduct } from './marketplace.helpers';
import { CreateHeadOfficeProductInput, ProductListQuery } from '../marketplace.model';
import { createHeadOfficeProductSchema } from '../marketplace.schema';

@Injectable()
export class CatalogService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.product, 'Product');
  }

  async listPublishedProducts(query: ProductListQuery) {
    await assertSiteFeatureEnabled(this.prisma, 'marketplace');
    const products = await this.prisma.product.findMany({
      where: {
        approvalStatus: ApprovalStatus.published,
        ...(query.destinationId ? { destinationId: query.destinationId } : {}),
        ...(query.category ? { category: query.category } : {}),
        ...(query.q
          ? {
              OR: [
                { title: { contains: query.q, mode: 'insensitive' } },
                { description: { contains: query.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        destination: { select: { id: true, name: true, slug: true, country: true } },
        branchInventory: {
          select: {
            branchId: true,
            variantId: true,
            availableQty: true,
            fulfilmentCountries: true,
          },
        },
      },
      orderBy: { createdAtUtc: 'desc' },
    });

    return products.map((p) => ({
      ...serializeProduct(p),
      totalAvailableQty: p.branchInventory.reduce((acc, inv) => acc + inv.availableQty, 0),
    }));
  }

  async getPublishedProductDetail(productId: string) {
    await assertSiteFeatureEnabled(this.prisma, 'marketplace');
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        destination: { select: { id: true, name: true, slug: true, country: true } },
        branchInventory: {
          include: {
            branch: { select: { id: true, name: true, branchCode: true, ownershipType: true } },
          },
        },
      },
    });

    if (!product || product.approvalStatus !== ApprovalStatus.published) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Published product not found',
      });
    }

    return {
      ...serializeProduct(product),
      totalAvailableQty: product.branchInventory.reduce((acc, inv) => acc + inv.availableQty, 0),
    };
  }

  async createHeadOfficeProduct(adminUserId: string, body: CreateHeadOfficeProductInput) {
    const data = this.parse(
      createHeadOfficeProductSchema,
      body,
      'Invalid product creation payload',
    );
    await this.findByIdOrThrow(data.destinationId, {
      delegate: this.prisma.destination,
      select: { id: true },
      notFoundMessage: 'Destination not found',
    });

    const sku =
      data.sku ||
      `SKU-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const approvalStatus = data.publishImmediately
      ? ApprovalStatus.published
      : ApprovalStatus.draft;

    const product = await this.prisma.product.create({
      data: {
        destinationId: data.destinationId,
        sku,
        title: data.title,
        category: data.category,
        description: data.description,
        variantsJson: (data.variantsJson ?? []) as Prisma.InputJsonValue,
        basePriceMinor: BigInt(data.basePriceMinor),
        baseCurrency: data.baseCurrency.toUpperCase(),
        countryPricing: (data.countryPricing ?? []) as Prisma.InputJsonValue,
        weightGrams: data.weightGrams,
        ownershipOrigin: 'head_office',
        approvalStatus,
        reviewedByStaffId: data.publishImmediately ? adminUserId : null,
        approvedAtUtc: data.publishImmediately ? new Date() : null,
      },
    });

    return serializeProduct(product);
  }

  async listAdminProducts() {
    const rows = await this.prisma.product.findMany({
      include: {
        destination: { select: { id: true, name: true } },
        createdByBranch: { select: { id: true, name: true } },
      },
      orderBy: { createdAtUtc: 'desc' },
    });
    return rows.map((p) => serializeProduct(p));
  }

  async listBranchProducts(principal: AuthenticatedPrincipal) {
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
    const rows = await this.prisma.product.findMany({
      where: {
        OR: [{ createdByBranchId: branchId }, { approvalStatus: ApprovalStatus.published }],
      },
      include: { destination: { select: { id: true, name: true } } },
      orderBy: { createdAtUtc: 'desc' },
    });
    return rows.map((p) => serializeProduct(p));
  }
}
