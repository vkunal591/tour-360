import { BookingCreateValues, ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import { CustomerBookingItem, PublicPackageOption } from './bookings.model';

export async function fetchCustomerBookings(): Promise<CustomerBookingItem[]> {
  return (await apiClient.get<CustomerBookingItem[]>(ENDPOINTS.BOOKINGS.LIST)).data;
}

export async function fetchPublicTourPackages(): Promise<PublicPackageOption[]> {
  return (await apiClient.get<PublicPackageOption[]>(ENDPOINTS.DISCOVERY.TOURS, { skipAuth: true })).data;
}

export async function createCustomerBooking(payload: BookingCreateValues) {
  return apiClient.post(ENDPOINTS.BOOKINGS.CREATE, payload);
}

export async function cancelCustomerBooking(params: { id: string; reason?: string }) {
  return apiClient.post(ENDPOINTS.BOOKINGS.CANCEL(params.id), { reason: params.reason });
}

export async function confirmBookingActivities(params: { bookingId: string; accept: boolean }) {
  return apiClient.post(ENDPOINTS.BOOKINGS.CONFIRM_ACTIVITIES(params.bookingId), {
    accept: params.accept,
  });
}
