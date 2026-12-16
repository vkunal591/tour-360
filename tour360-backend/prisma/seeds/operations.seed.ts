import { DiscountType, PrismaClient, ReviewTargetType, TicketPriority, TicketStatus } from '@prisma/client';
import { SeededBookings } from './bookings.seed';
import { SeededBranches } from './branches.seed';
import { SeededCustomers } from './customers.seed';
import { SeededOrders } from './orders.seed';
import { SeededProducts } from './products.seed';
import { SeededStaff } from './staff.seed';
import { SeededPackages } from './tours.seed';

export async function seedOperations(
  prisma: PrismaClient,
  customers: SeededCustomers,
  branches: SeededBranches,
  staff: SeededStaff,
  bookings: SeededBookings,
  pkgs: SeededPackages,
  products: SeededProducts,
  orders: SeededOrders,
) {
  await prisma.supportTicket.upsert({
    where: { ticketCode: 'TKT-9001' },
    update: {},
    create: {
      ticketCode: 'TKT-9001',
      customerId: customers.sampleCustomer.id,
      category: 'live_stream',
      referenceId: bookings.confirmedBooking.bookingCode,
      branchId: branches.agraBranch.id,
      assignedStaffId: staff.branchManagerUser.id,
      priority: TicketPriority.high,
      status: TicketStatus.open,
      subject: 'Audio headset mic check before Taj Mahal WebXR session',
      messagesJson: [{ sender: 'customer', text: 'Hi team, checking if Meta Quest 3 spatial audio works directly in Safari/WebXR.', at: new Date().toISOString() }],
    },
  });

  await prisma.supportTicket.upsert({
    where: { ticketCode: 'TKT-9002' },
    update: {},
    create: {
      ticketCode: 'TKT-9002',
      customerId: customers.kenjiCustomer.id,
      category: 'billing_refund',
      referenceId: bookings.policyPendingBooking.bookingCode,
      branchId: branches.agraBranch.id,
      assignedStaffId: staff.superAdmin.id,
      escalatedToHeadOffice: true,
      priority: TicketPriority.urgent,
      status: TicketStatus.escalated,
      subject: 'Expedite policy approval for Yamuna boat add-on quote',
      messagesJson: [{ sender: 'customer', text: 'Our sunrise slot is tomorrow — please approve the branch quote.', at: new Date().toISOString() }],
    },
  });

  await prisma.supportTicket.upsert({
    where: { ticketCode: 'TKT-9003' },
    update: {},
    create: {
      ticketCode: 'TKT-9003',
      customerId: customers.elenaCustomer.id,
      category: 'marketplace_order',
      referenceId: 'T360-ORD-2003',
      branchId: branches.romeBranch.id,
      priority: TicketPriority.low,
      status: TicketStatus.resolved,
      subject: 'Invoice PDF request for Roman Mosaic shipment',
      messagesJson: [{ sender: 'staff', text: 'Tax invoice emailed cleanly.', at: new Date().toISOString() }],
    },
  });

  const reviewSeeds: Array<{ targetType: ReviewTargetType; targetId: string; customerId: string; bookingOrOrderId: string; comment: string }> = [
    {
      targetType: 'tour_package',
      targetId: pkgs.colosseumPkg.id,
      customerId: customers.elenaCustomer.id,
      bookingOrOrderId: bookings.completedBooking.id,
      comment: 'Incredible underground WebXR perspective with Marco guiding every archway!',
    },
    {
      targetType: 'tour_package',
      targetId: pkgs.tajPkg.id,
      customerId: customers.sampleCustomer.id,
      bookingOrOrderId: bookings.confirmedBooking.id,
      comment: 'Sunrise 360° broadcast over the Yamuna courtyard felt remarkably clear and personal.',
    },
    {
      targetType: 'product',
      targetId: products.tajProduct.id,
      customerId: customers.sampleCustomer.id,
      bookingOrOrderId: orders.agraOrder.id,
      comment: 'Authentic Makrana marble inlay work arrived securely packaged straight from the Agra branch.',
    },
  ];
  const romeOrderRecord = await prisma.order.findUnique({ where: { orderCode: 'T360-ORD-2003' } });
  if (romeOrderRecord) {
    reviewSeeds.push({
      targetType: 'product',
      targetId: products.romeMosaicProduct.id,
      customerId: customers.elenaCustomer.id,
      bookingOrOrderId: romeOrderRecord.id,
      comment: 'Museum-grade mosaic craftsmanship with full origin certificate from Rome branch.',
    });
  }

  for (const rev of reviewSeeds) {
    const exists = await prisma.review.findFirst({ where: { bookingOrOrderId: rev.bookingOrOrderId } });
    if (!exists) {
      await prisma.review.create({ data: { ...rev, rating: 5, moderationStatus: 'published' } });
    }
  }

  await prisma.coupon.upsert({
    where: { code: 'WELCOME20' },
    update: {},
    create: {
      code: 'WELCOME20', scope: 'global', discountType: DiscountType.percent, discountValue: 20, currency: 'USD',
      maxUses: 500, usedCount: 14, validFromUtc: new Date('2026-01-01T00:00:00Z'), validUntilUtc: new Date('2027-12-31T23:59:59Z'), isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'VRHERITAGE500' },
    update: {},
    create: {
      code: 'VRHERITAGE500', scope: 'india', discountType: DiscountType.fixed_minor, discountValue: 50000, currency: 'INR',
      maxUses: 200, usedCount: 7, validFromUtc: new Date('2026-01-01T00:00:00Z'), validUntilUtc: new Date('2027-06-30T23:59:59Z'), isActive: true,
    },
  });

  const existingBanner = await prisma.cmsBanner.findFirst({
    where: { title: 'Step Inside the Taj Mahal at Dawn in 8K 360°' },
  });
  if (!existingBanner) {
    await prisma.cmsBanner.createMany({
      data: [
        {
          placement: 'hero',
          title: 'Step Inside the Taj Mahal at Dawn in 8K 360°',
          subtitle: 'Interactive live-guided WebXR tours & authentic Pietra Dura handicrafts.',
          ctaLabel: 'Explore Sunrise Tours',
          ctaUrl: '/destinations/taj-mahal-agra',
          sortOrder: 1,
          isActive: true,
        },
        {
          placement: 'promo_strip',
          title: 'Use WELCOME20 for 20% off your first Live VR Guided Tour',
          subtitle: 'Valid across India, Italy & upcoming heritage regions.',
          ctaLabel: 'Browse Catalog',
          ctaUrl: '/destinations',
          sortOrder: 2,
          isActive: true,
        },
      ],
    });
  }
}
