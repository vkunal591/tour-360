import { ApprovalStatus, OwnershipOrigin, PrismaClient } from '@prisma/client';
import { SeededBranches } from './branches.seed';
import { SeededDestinations } from './destinations.seed';
import { SeededExtraIndiaProducts } from './products-extra-india.seed';
import { SeededExtraRomeProducts } from './products-extra-rome.seed';

export interface LinkedCatalogItem {
  sku: string;
  destId: string;
  branchId: string;
  title: string;
  category: string;
  description: string;
  price: number;
  currency: string;
  weight: number;
  qty: number;
  countries: string[];
  variants: Array<{ id: string; label: string; priceMinor?: number }>;
}

export async function upsertLinkedCatalog(prisma: PrismaClient, items: LinkedCatalogItem[]) {
  for (const item of items) {
    const prod = await prisma.product.upsert({
      where: { sku: item.sku },
      update: { variantsJson: item.variants, approvalStatus: ApprovalStatus.published },
      create: {
        destinationId: item.destId,
        sku: item.sku,
        title: item.title,
        category: item.category,
        description: item.description,
        variantsJson: item.variants,
        basePriceMinor: BigInt(item.price),
        baseCurrency: item.currency,
        weightGrams: item.weight,
        ownershipOrigin: OwnershipOrigin.head_office,
        approvalStatus: ApprovalStatus.published,
      },
    });
    const variantId = item.variants[0]?.id ?? 'default';
    await prisma.branchInventory.upsert({
      where: {
        branchId_productId_variantId: { branchId: item.branchId, productId: prod.id, variantId },
      },
      update: { availableQty: item.qty },
      create: {
        branchId: item.branchId,
        productId: prod.id,
        variantId,
        allocatedQty: Math.max(item.qty + 2, 0),
        reservedQty: 0,
        availableQty: item.qty,
        fulfilmentCountries: item.countries,
      },
    });
  }
}

export async function seedProducts(
  prisma: PrismaClient,
  dests: SeededDestinations,
  branches: SeededBranches,
  seedIndiaExtra: SeededExtraIndiaProducts,
  seedRomeExtra: SeededExtraRomeProducts,
) {
  const tajProduct = await prisma.product.upsert({
    where: { sku: 'AGR-MARBLE-001' },
    update: {},
    create: {
      destinationId: dests.tajDest.id,
      sku: 'AGR-MARBLE-001',
      title: 'Agra Pietra Dura Marble Inlay Jewellery Box',
      category: 'handicraft',
      description: 'Handcrafted white Makrana marble box with traditional semiprecious stone inlay.',
      basePriceMinor: BigInt(3900),
      baseCurrency: 'USD',
      weightGrams: 650,
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
    },
  });

  const jaipurScarfProduct = await prisma.product.upsert({
    where: { sku: 'JAI-BLOCK-002' },
    update: {},
    create: {
      destinationId: dests.jaipurDest.id,
      sku: 'JAI-BLOCK-002',
      title: 'Sanganeri Hand-Block Indigo Silk Scarf',
      category: 'textile',
      description: 'Natural vegetable-dyed mulberry silk scarf printed in Sanganer, Jaipur.',
      basePriceMinor: BigInt(249900),
      baseCurrency: 'INR',
      weightGrams: 180,
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
    },
  });

  const romeMosaicProduct = await prisma.product.upsert({
    where: { sku: 'ROM-MOSAIC-003' },
    update: {},
    create: {
      destinationId: dests.romeDest.id,
      sku: 'ROM-MOSAIC-003',
      title: 'Roman Micro-Mosaic Terracotta Medallion',
      category: 'artifact',
      description: 'Artisanal Roman mosaic medallion crafted using classic tesserae tiles.',
      basePriceMinor: BigInt(5400),
      baseCurrency: 'EUR',
      weightGrams: 420,
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
    },
  });

  const pendingPaintingProduct = await prisma.product.upsert({
    where: { sku: 'AGR-MINIATURE-004' },
    update: {},
    create: {
      destinationId: dests.tajDest.id,
      sku: 'AGR-MINIATURE-004',
      title: 'Mughal Miniature Silk Painting (Signed)',
      category: 'art',
      description: 'Branch-curated fine brushwork painting by Agra heritage guild artisans.',
      basePriceMinor: BigInt(650000),
      baseCurrency: 'INR',
      weightGrams: 300,
      ownershipOrigin: OwnershipOrigin.company_branch,
      createdByBranchId: branches.agraBranch.id,
      approvalStatus: ApprovalStatus.pending_approval,
    },
  });

  for (const inv of [
    { branchId: branches.agraBranch.id, productId: tajProduct.id, allocatedQty: 25, reservedQty: 1, availableQty: 24, countries: ['IN', 'US', 'GB'] },
    { branchId: branches.jaipurFranchiseBranch.id, productId: jaipurScarfProduct.id, allocatedQty: 40, reservedQty: 2, availableQty: 38, countries: ['IN', 'AE', 'SG'] },
    { branchId: branches.romeBranch.id, productId: romeMosaicProduct.id, allocatedQty: 18, reservedQty: 0, availableQty: 18, countries: ['IT', 'FR', 'DE', 'US'] },
  ]) {
    await prisma.branchInventory.upsert({
      where: { branchId_productId_variantId: { branchId: inv.branchId, productId: inv.productId, variantId: 'default' } },
      update: {},
      create: {
        branchId: inv.branchId,
        productId: inv.productId,
        variantId: 'default',
        allocatedQty: inv.allocatedQty,
        reservedQty: inv.reservedQty,
        availableQty: inv.availableQty,
        fulfilmentCountries: inv.countries,
      },
    });
  }

  await upsertLinkedCatalog(prisma, [...seedIndiaExtra(dests, branches), ...seedRomeExtra(dests, branches)]);
  return { tajProduct, jaipurScarfProduct, romeMosaicProduct, pendingPaintingProduct };
}

export type SeededProducts = Awaited<ReturnType<typeof seedProducts>>;
