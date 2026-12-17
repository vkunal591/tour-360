import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import {
  DestItem,
  GuideItem,
  LinkedProductItem,
  ProductDetailResponse,
  TourItem,
} from './destinations.model';

export async function fetchDestinations(): Promise<DestItem[]> {
  return (await apiClient.get<DestItem[]>(ENDPOINTS.DISCOVERY.DESTINATIONS, { skipAuth: true })).data;
}

export async function fetchPublicTours(): Promise<TourItem[]> {
  return (await apiClient.get<TourItem[]>(ENDPOINTS.DISCOVERY.TOURS, { skipAuth: true })).data;
}

export async function fetchDestinationDetail(slug: string): Promise<DestItem> {
  return (await apiClient.get<DestItem>(ENDPOINTS.DISCOVERY.DESTINATION_DETAIL(slug), { skipAuth: true })).data;
}

export async function fetchDestinationTours(destId: string): Promise<TourItem[]> {
  return (await apiClient.get<TourItem[]>(ENDPOINTS.DISCOVERY.DESTINATION_TOURS(destId), { skipAuth: true })).data;
}

export async function fetchDestinationGuides(destId: string): Promise<GuideItem[]> {
  return (await apiClient.get<GuideItem[]>(ENDPOINTS.DISCOVERY.DESTINATION_GUIDES(destId), { skipAuth: true })).data;
}

export async function fetchDestinationProducts(destId: string): Promise<LinkedProductItem[]> {
  return (await apiClient.get<LinkedProductItem[]>(ENDPOINTS.DISCOVERY.DESTINATION_PRODUCTS(destId), { skipAuth: true })).data;
}

export async function fetchProductDetail(productId: string): Promise<ProductDetailResponse> {
  return (await apiClient.get<ProductDetailResponse>(ENDPOINTS.MARKETPLACE.PRODUCT_DETAIL(productId), { skipAuth: true })).data;
}

export async function addCraftToServerBag(productId: string, variantId = 'default', qty = 1) {
  return apiClient.post(ENDPOINTS.MARKETPLACE.CART_ITEMS, { productId, variantId, qty });
}
