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
