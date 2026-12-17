import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';
import { CartItem } from '@/store/useCartStore';
import { OrderSummary, ShippingAddressForm } from './orders.model';

export async function fetchCustomerOrders(): Promise<OrderSummary[]> {
  return (await apiClient.get<OrderSummary[]>(ENDPOINTS.MARKETPLACE.ORDERS)).data;
}

export async function submitCartCheckout(params: {
  shippingAddress: ShippingAddressForm;
  items: CartItem[];
}): Promise<OrderSummary> {
  const orderRes = await apiClient.post<OrderSummary>(ENDPOINTS.MARKETPLACE.ORDERS, {
    shippingAddress: params.shippingAddress,
    items: params.items.map((i) => ({
      productId: i.productId,
      variantId: i.variantId,
      qty: i.qty,
    })),
  });
  await apiClient.post(ENDPOINTS.PAYMENTS.CREATE_ORDER, { orderId: orderRes.data.id });
  return orderRes.data;
}

export async function submitOrderReview(params: {
  order: OrderSummary;
  rating: number;
  comment: string;
}) {
  const productId = params.order.items?.[0]?.productId ?? params.order.id;
  return apiClient.post(ENDPOINTS.DISCOVERY.REVIEWS, {
    targetType: 'product',
    targetId: productId,
    bookingOrOrderId: params.order.id,
    rating: params.rating,
    comment: params.comment.trim() || undefined,
  });
}
