import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import { DestCardItem, ProductCardItem, ReviewItem, TourCardItem } from './home.model';

export async function fetchHomeDestinations(): Promise<DestCardItem[]> {
  return (await apiClient.get<DestCardItem[]>(ENDPOINTS.DISCOVERY.DESTINATIONS, { skipAuth: true })).data;
}

export async function fetchHomeTours(): Promise<TourCardItem[]> {
  return (await apiClient.get<TourCardItem[]>(ENDPOINTS.DISCOVERY.TOURS, { skipAuth: true })).data;
}

export async function fetchHomeProducts(): Promise<ProductCardItem[]> {
  return (await apiClient.get<ProductCardItem[]>(ENDPOINTS.MARKETPLACE.PRODUCTS, { skipAuth: true })).data;
}

export async function fetchHomeReviews(): Promise<ReviewItem[]> {
  return (await apiClient.get<ReviewItem[]>(ENDPOINTS.DISCOVERY.REVIEWS, { skipAuth: true })).data;
}
