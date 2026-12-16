import { OrderStatus, PrismaClient } from '@prisma/client';
import { SeededBranches } from './branches.seed';
import { SeededCustomers } from './customers.seed';
import { SeededProducts } from './products.seed';

export async function seedOrders(
  prisma: PrismaClient,
  customers: SeededCustomers,
  branches: SeededBranches,
  products: SeededProducts,
) {
  const agraOrder = await prisma.order.upsert({
    where: { orderCode: 'T360-ORD-2001' },
    update: {},
    create: {
      orderCode: 'T360-ORD-2001',
      customerId: customers.sampleCustomer.id,
      fulfilmentBranchId: branches.agraBranch.id,
      shippingAddress: { line1: '14 Indiranagar', city: 'Bengaluru', country: 'IN', postal: '560038' },
      pricingSnapshot: { totalMinor: 3900, currency: 'USD' },
      status: OrderStatus.confirmed,
      items: {
        create: [
          {
            productId: products.tajProduct.id,
            qty: 1,
            unitPriceMinor: BigInt(3900),
            currency: 'USD',
            itemSnapshot: { title: products.tajProduct.title, sku: products.tajProduct.sku },
          },
        ],
      },
    },
  });

  await prisma.order.upsert({
    where: { orderCode: 'T360-ORD-2002' },
    update: {},
    create: {
      orderCode: 'T360-ORD-2002',
      customerId: customers.kenjiCustomer.id,
      fulfilmentBranchId: branches.jaipurFranchiseBranch.id,
      shippingAddress: { line1: '3-1-1 Roppongi', city: 'Tokyo', country: 'JP', postal: '106-6126' },
      pricingSnapshot: { totalMinor: 249900, currency: 'INR' },
      status: OrderStatus.shipped,
      carrier: 'DHL Express',
      trackingNumber: 'DHL-2026-884120',
      shippedAtUtc: new Date(Date.now() - 24 * 3600_000),
      items: {
        create: [
          {
            productId: products.jaipurScarfProduct.id,
            qty: 1,
            unitPriceMinor: BigInt(249900),
            currency: 'INR',
            itemSnapshot: { title: products.jaipurScarfProduct.title, sku: products.jaipurScarfProduct.sku },
          },
        ],
      },
    },
  });

  await prisma.order.upsert({
    where: { orderCode: 'T360-ORD-2003' },
    update: {},
    create: {
      orderCode: 'T360-ORD-2003',
      customerId: customers.elenaCustomer.id,
      fulfilmentBranchId: branches.romeBranch.id,
      shippingAddress: { line1: 'Via Montenapoleone 8', city: 'Milan', country: 'IT', postal: '20121' },
      pricingSnapshot: { totalMinor: 5400, currency: 'EUR' },
      status: OrderStatus.delivered,
      carrier: 'UPS Europe',
      trackingNumber: '1Z999AA1019283',
      shippedAtUtc: new Date(Date.now() - 72 * 3600_000),
      deliveredAtUtc: new Date(Date.now() - 12 * 3600_000),
      items: {
        create: [
          {
            productId: products.romeMosaicProduct.id,
            qty: 1,
            unitPriceMinor: BigInt(5400),
            currency: 'EUR',
            itemSnapshot: { title: products.romeMosaicProduct.title, sku: products.romeMosaicProduct.sku },
          },
        ],
      },
    },
  });

  return { agraOrder };
}

export type SeededOrders = Awaited<ReturnType<typeof seedOrders>>;
