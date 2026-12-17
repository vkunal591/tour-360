import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import { JoinSessionResponse, VrLinkedProduct } from './virtualTour.model';

export async function fetchVrLinkedProducts(): Promise<VrLinkedProduct[]> {
  return (await apiClient.get<VrLinkedProduct[]>(ENDPOINTS.MARKETPLACE.PRODUCTS, { skipAuth: true })).data;
}

export async function joinLiveSession(sessionId: string, handoffCode?: string) {
  return apiClient.post<JoinSessionResponse>(ENDPOINTS.SESSIONS.JOIN(sessionId), { handoffCode });
}

export async function createVrHandoff(sessionId: string) {
  return apiClient.post<{ code: string; vrUrl: string }>(ENDPOINTS.SESSIONS.VR_HANDOFF(sessionId), {});
}
