import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import { StoreProduct } from './marketplace.model';

export async function fetchMarketplaceProducts(): Promise<StoreProduct[]> {
  return (await apiClient.get<StoreProduct[]>(ENDPOINTS.MARKETPLACE.PRODUCTS, { skipAuth: true })).data;
}

export async function syncCartItemToServer(productId: string, qty = 1) {
  return apiClient.post(ENDPOINTS.MARKETPLACE.CART_ITEMS, { productId, qty });
}
