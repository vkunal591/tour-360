import { CurrencyCode } from '@tour360/shared-contracts';

export interface AdminProductRow {
  id: string;
  sku: string;
  title: string;
  category: string;
  approvalStatus: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  destination?: { name: string };
}

export interface AdminOrderRow {
  id: string;
  orderCode: string;
  status: string;
  trackingNumber?: string | null;
  carrier?: string | null;
  createdAtUtc?: string;
  customer?: { fullName: string };
  fulfilmentBranch?: { name: string; branchCode: string };
}

export interface BranchInventoryRow {
  id: string;
  variantId: string;
  allocatedQty: number;
  reservedQty: number;
  availableQty: number;
  product?: { sku: string; title: string };
}

export interface BranchOrderRow {
  id: string;
  orderCode: string;
  status: string;
  trackingNumber?: string | null;
  carrier?: string | null;
  createdAtUtc?: string;
  customer?: { fullName: string };
}

export interface MarketplaceDestinationOption {
  id: string;
  name: string;
}

export interface MarketplaceBranchOption {
  id: string;
  name: string;
  branchCode: string;
}

export interface CreateProductForm {
  destinationId: string;
  title: string;
  category: string;
  description: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  weightGrams: number;
}

export const EMPTY_CREATE_PRODUCT_FORM: CreateProductForm = {
  destinationId: '',
  title: '',
  category: 'handicraft',
  description: '',
  basePriceMinor: 3500,
  baseCurrency: 'USD',
  weightGrams: 450,
};

export interface AllocateStockForm {
  branchId: string;
  productId: string;
  variantId: string;
  allocatedQty: number;
}

export const EMPTY_ALLOCATE_STOCK_FORM: AllocateStockForm = {
  branchId: '',
  productId: '',
  variantId: 'default',
  allocatedQty: 50,
};
