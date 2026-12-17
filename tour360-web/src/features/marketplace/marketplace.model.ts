import type { CurrencyCode } from '@tour360/shared-contracts';
import type { FilterTab } from '@/components/ui/CustomerDataTableCard';
import type { DetailField } from '@/components/ui/DetailGrid';

export interface StoreProduct {
  id: string;
  sku: string;
  title: string;
  category: string;
  description: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  weightGrams: number;
  totalAvailableQty?: number;
  destination?: { id: string; slug?: string; name: string };
}

export function buildMarketplaceTabs(products: StoreProduct[]): FilterTab[] {
  return [
    { key: 'all', label: 'All Keepsakes', badgeCount: products.length },
    { key: 'handicraft', label: 'Handicrafts', badgeCount: products.filter((p) => p.category === 'handicraft').length },
    { key: 'textile', label: 'Textiles', badgeCount: products.filter((p) => p.category === 'textile').length },
    { key: 'artifact', label: 'Mosaics & Stone', badgeCount: products.filter((p) => p.category === 'artifact').length },
    { key: 'vr_gear', label: 'VR Viewers', badgeCount: products.filter((p) => p.category === 'vr_gear').length },
  ];
}

export function buildProductDetailFields(
  product: StoreProduct,
  formatPrice: (minor: number, currency?: CurrencyCode) => string,
): DetailField[] {
  return [
    { label: 'SKU', value: product.sku, mono: true },
    { label: 'Category', value: product.category.replace('_', ' ') },
    { label: 'Linked Place', value: product.destination?.name ?? 'Regional Guild' },
    { label: 'Weight', value: `${product.weightGrams}g` },
    { label: 'Available Stock', value: `${product.totalAvailableQty ?? 15} units ready` },
    {
      label: 'Price',
      value: formatPrice(Number(product.basePriceMinor), product.baseCurrency),
      mono: true,
    },
    { label: 'Craft Story', value: product.description, fullWidth: true },
  ];
}
