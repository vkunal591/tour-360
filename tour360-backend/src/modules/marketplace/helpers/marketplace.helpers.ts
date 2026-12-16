import { ConflictException } from '@nestjs/common';
import { ERROR_CODES } from '@tour360/shared-contracts';

export function serializeProduct<T extends { basePriceMinor: bigint | number }>(product: T) {
  return {
    ...product,
    basePriceMinor: Number(product.basePriceMinor),
  };
}

export function serializeOrder<T extends { items?: Array<{ unitPriceMinor: bigint | number }> }>(
  order: T,
) {
  return {
    ...order,
    items: Array.isArray(order.items)
      ? order.items.map((item) => ({
          ...item,
          unitPriceMinor: Number(item.unitPriceMinor),
        }))
      : [],
  };
}

export function calculateShippingMinor(weightGrams: number, countryCode: string): number {
  const safeWeight = Math.max(0, weightGrams);
  const slabs = Math.max(1, Math.ceil(safeWeight / 500));
  const perSlab = countryCode.toUpperCase() === 'IN' ? 1500 : 300;
  const baseFee = countryCode.toUpperCase() === 'IN' ? 4900 : 500;
  return baseFee + (slabs - 1) * perSlab;
}

export function selectFulfilmentBranch(
  requestedItems: Array<{ productId: string; variantId: string; qty: number }>,
  productMap: Map<
    string,
    {
      branchInventory: Array<{
        id: string;
        branchId: string;
        variantId: string;
        availableQty: number;
        fulfilmentCountries: string[];
      }>;
    }
  >,
  countryCode: string,
) {
  const firstProduct = productMap.get(requestedItems[0].productId)!;
  const countryUpper = countryCode.toUpperCase();
  const candidateBranchIds = Array.from(
    new Set(firstProduct.branchInventory.map((b) => b.branchId)),
  );

  const sortedBranchIds = candidateBranchIds.sort((a, b) => {
    const aMatches = firstProduct.branchInventory.some(
      (inv) =>
        inv.branchId === a &&
        inv.fulfilmentCountries.map((c) => c.toUpperCase()).includes(countryUpper),
    );
    const bMatches = firstProduct.branchInventory.some(
      (inv) =>
        inv.branchId === b &&
        inv.fulfilmentCountries.map((c) => c.toUpperCase()).includes(countryUpper),
    );
    return Number(bMatches) - Number(aMatches);
  });

  for (const branchId of sortedBranchIds) {
    const chosenInventoryByKey = new Map<string, { id: string; availableQty: number }>();
    let allSatisfied = true;

    for (const reqItem of requestedItems) {
      const p = productMap.get(reqItem.productId)!;
      const inv = p.branchInventory.find(
        (b) =>
          b.branchId === branchId &&
          b.variantId === reqItem.variantId &&
          b.availableQty >= reqItem.qty,
      );
      if (!inv) {
        allSatisfied = false;
        break;
      }
      chosenInventoryByKey.set(`${reqItem.productId}:${reqItem.variantId}`, {
        id: inv.id,
        availableQty: inv.availableQty,
      });
    }

    if (allSatisfied) {
      return { chosenBranchId: branchId, chosenInventoryByKey };
    }
  }

  throw new ConflictException({
    code: ERROR_CODES.OUT_OF_STOCK,
    message: 'No single fulfilment branch has sufficient stock for all requested items',
  });
}
