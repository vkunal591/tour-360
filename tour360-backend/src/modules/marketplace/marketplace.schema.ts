import { z } from 'zod';
import { nonEmptyStringSchema } from '../../core/base/base.schema';

export const cartQtySchema = z.object({
  qty: z.number().int().min(1, 'qty must be at least 1'),
});

export const addCartItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().trim().optional(),
  qty: z.number().int().min(1, 'qty must be at least 1'),
});

export const createHeadOfficeProductSchema = z.object({
  destinationId: z.string().min(1),
  sku: z.string().trim().optional(),
  title: nonEmptyStringSchema('title', 200),
  category: nonEmptyStringSchema('category', 100),
  description: nonEmptyStringSchema('description', 5000),
  variantsJson: z.array(z.unknown()).optional(),
  basePriceMinor: z.coerce.number().int().nonnegative(),
  baseCurrency: z.string().trim().length(3),
  countryPricing: z.array(z.unknown()).optional(),
  weightGrams: z.coerce.number().int().nonnegative(),
  publishImmediately: z.boolean().optional(),
});

export const allocateInventorySchema = z.object({
  branchId: z.string().min(1),
  productId: z.string().min(1),
  variantId: z.string().trim().optional(),
  allocatedQty: z.number().int().min(0, 'allocatedQty must be non-negative'),
  fulfilmentCountries: z.array(z.string()).optional(),
});

export const updateBranchInventorySchema = z.object({
  allocatedQty: z.number().int().min(0).optional(),
  fulfilmentCountries: z.array(z.string()).optional(),
});

export const checkoutOrderSchema = z.object({
  shippingAddress: z.object({
    fullName: nonEmptyStringSchema('fullName', 160),
    line1: nonEmptyStringSchema('line1', 240),
    city: z.string().trim().default(''),
    countryCode: nonEmptyStringSchema('countryCode', 8),
    postalCode: z.string().trim().default(''),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().trim().optional(),
        qty: z.number().int().min(1),
      }),
    )
    .optional(),
});

export const requestReturnSchema = z.object({
  reason: z.string().trim().min(4, 'Return reason is required'),
});

export const fulfilBranchOrderSchema = z.object({
  status: z.enum(['packing', 'shipped', 'delivered']),
  trackingNumber: z.string().trim().optional(),
  carrier: z.string().trim().optional(),
});

export type AddCartItemInput = z.infer<typeof addCartItemSchema>;
export type CreateHeadOfficeProductInput = z.infer<typeof createHeadOfficeProductSchema>;
export type AllocateInventoryInput = z.infer<typeof allocateInventorySchema>;
export type UpdateBranchInventoryInput = z.infer<typeof updateBranchInventorySchema>;
export type CheckoutOrderInput = z.infer<typeof checkoutOrderSchema>;
export type FulfilBranchOrderInput = z.infer<typeof fulfilBranchOrderSchema>;
