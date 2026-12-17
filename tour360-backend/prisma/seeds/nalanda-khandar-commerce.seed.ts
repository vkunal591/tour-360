import { BookingStatus, DiscountType, OrderStatus, PaymentGateway, PaymentStatus, PrismaClient, ReviewTargetType, SettlementStatus, TicketPriority, TicketStatus, UserType } from '@prisma/client';
import { SeededCustomers } from './customers.seed';
import type { SeededNalandaSetup } from './nalanda-khandar-setup.seed';
import { upsertLinkedCatalog } from './products.seed';

export async function seedNalandaKhandarCommerce(prisma: PrismaClient, customers: SeededCustomers, nalanda: SeededNalandaSetup) {
  const { nalandaBranch, nalandaManager, anandGuide, khandarDest, khandarLivePkg, scheduledNalandaSession, completedNalandaSession } = nalanda;

  await upsertLinkedCatalog(prisma, [
    {
      sku: 'NAL-STUPA-001', destId: khandarDest.id, branchId: nalandaBranch.id, title: 'Nalanda Terracotta Votive Stupa Miniature',
      category: 'artifact', description: 'Hand-molded Bihar terracotta stupa replica inspired by Temple Site No. 3 motifs.',
      price: 189900, currency: 'INR', weight: 620, qty: 24, countries: ['IN', 'US', 'GB', 'JP', 'SG'],
      variants: [{ id: 'v-5in', label: '5-inch Earth Terracotta', priceMinor: 189900 }, { id: 'v-8in', label: '8-inch Heritage Edition', priceMinor: 279900 }],
    },
    {
      sku: 'NAL-SCROLL-002', destId: khandarDest.id, branchId: nalandaBranch.id, title: 'Pali Palm-Leaf Sutra Facsimile Scroll',
      category: 'art', description: 'Archival botanical-ink calligraphy inspired by ancient Nalanda library palm-leaf manuscripts.',
      price: 249900, currency: 'INR', weight: 280, qty: 18, countries: ['IN', 'US', 'JP', 'SG'],
      variants: [{ id: 'default', label: 'Cedar Box Rolled Scroll' }],
    },
    {
      sku: 'NAL-TUSSAR-003', destId: khandarDest.id, branchId: nalandaBranch.id, title: 'Nalanda & Bhagalpur Handloom Tussar Peace Stole',
      category: 'textile', description: 'Unbleached wild Bihar tussar silk stole woven with subtle saffron lotus border.',
      price: 299900, currency: 'INR', weight: 210, qty: 15, countries: ['IN', 'US', 'GB', 'FR'],
      variants: [{ id: 'default', label: '72 x 22 inch Handloom' }],
    },
    {
      sku: 'NAL-INCENSE-004', destId: khandarDest.id, branchId: nalandaBranch.id, title: 'Rajgir Cedar & Sacred Lotus Monastery Incense Box',
      category: 'wellness', description: 'Hand-rolled bamboo-free herbal monastery cones blended with Rajgir cedarwood and lotus.',
      price: 119900, currency: 'INR', weight: 240, qty: 32, countries: ['IN', 'JP', 'SG', 'AE'],
      variants: [{ id: 'default', label: '48 Cones + Terracotta Burner' }],
    },
  ]);

  const stupaProd = await prisma.product.findUniqueOrThrow({ where: { sku: 'NAL-STUPA-001' } });
  const confirmedBk = await prisma.booking.upsert({
    where: { bookingCode: 'T360-BK-1005' },
    update: {},
    create: {
      bookingCode: 'T360-BK-1005', customerId: customers.sampleCustomer.id, destinationId: khandarDest.id,
      tourPackageId: khandarLivePkg.id, tourSessionId: scheduledNalandaSession.id, branchId: nalandaBranch.id,
      guideId: anandGuide.id, bookingType: 'family', participantCount: 3, language: 'hi',
      packageSnapshot: { title: khandarLivePkg.title, experienceType: khandarLivePkg.experienceType },
      pricingSnapshot: { totalMinor: 239700, currency: 'INR' }, status: BookingStatus.confirmed,
    },
  });
  const completedBk = await prisma.booking.upsert({
    where: { bookingCode: 'T360-BK-1006' },
    update: {},
    create: {
      bookingCode: 'T360-BK-1006', customerId: customers.kenjiCustomer.id, destinationId: khandarDest.id,
      tourPackageId: khandarLivePkg.id, tourSessionId: completedNalandaSession.id, branchId: nalandaBranch.id,
      guideId: anandGuide.id, bookingType: 'private', participantCount: 2, language: 'en',
      travelerName: 'Kenji Takahashi', pacingStyle: 'deep_heritage', preferredDateUtc: '2026-12-20', timeWindowLabel: '06:30 Dawn',
      packageSnapshot: { title: khandarLivePkg.title, experienceType: khandarLivePkg.experienceType, bespokeOptions: [{ id: 'curated_qa', label: 'Extended Historian Q&A', extraMinor: 25000 }] },
      pricingSnapshot: { unitMinor: 79900, conciergeFeeMinor: 0, activityOptionsMinor: 25000, totalMinor: 104900, currency: 'INR' }, status: BookingStatus.completed,
    },
  });
  const bespokePendingBk = await prisma.booking.upsert({
    where: { bookingCode: 'T360-BK-1007' },
    update: {},
    create: {
      bookingCode: 'T360-BK-1007', customerId: customers.sampleCustomer.id, destinationId: khandarDest.id,
      tourPackageId: khandarLivePkg.id, tourSessionId: scheduledNalandaSession.id, branchId: nalandaBranch.id,
      guideId: anandGuide.id, bookingType: 'custom', participantCount: 4, language: 'hi',
      travelerName: 'Meera & Family', pacingStyle: 'photo_angles', preferredDateUtc: '2026-12-26', timeWindowLabel: '17:30 Dusk',
      packageSnapshot: {
        title: khandarLivePkg.title, experienceType: khandarLivePkg.experienceType,
        bespokeOptions: [{ id: 'curated_qa', label: 'Extended Historian Q&A', extraMinor: 25000 }, { id: 'sunset_angle', label: 'Golden-Hour Courtyard Framing', extraMinor: 15000 }],
      },
      pricingSnapshot: { unitMinor: 79900, conciergeFeeMinor: 0, activityOptionsMinor: 40000, totalMinor: 359600, currency: 'INR' },
      status: BookingStatus.pending_activity_quote,
    },
  });
  const reqBespokeExists = await prisma.activityRequest.findFirst({ where: { bookingId: bespokePendingBk.id } });
  if (!reqBespokeExists) {
    await prisma.activityRequest.create({
      data: { bookingId: bespokePendingBk.id, customerId: customers.sampleCustomer.id, branchId: nalandaBranch.id, description: 'Golden-Hour Sariputta Stupa close-up zoom +Extended Historian Q&A (+bespoke option)', feasibilityStatus: 'pending_branch', extraChargeMinor: BigInt(40000), currency: 'INR' },
    });
  }
  const nalOrder = await prisma.order.upsert({
    where: { orderCode: 'T360-ORD-2004' },
    update: {},
    create: {
      orderCode: 'T360-ORD-2004', customerId: customers.sampleCustomer.id, fulfilmentBranchId: nalandaBranch.id,
      shippingAddress: { line1: '24 Boring Road', city: 'Patna', country: 'IN', postal: '800001' },
      pricingSnapshot: { totalMinor: 189900, currency: 'INR' }, status: OrderStatus.packing,
      items: { create: [{ productId: stupaProd.id, variantId: 'v-5in', qty: 1, unitPriceMinor: BigInt(189900), currency: 'INR', itemSnapshot: { title: stupaProd.title, sku: stupaProd.sku } }] },
    },
  });

  await prisma.payment.upsert({
    where: { gatewayOrderId: 'rzp_order_T360_1006' },
    update: {},
    create: { referenceType: 'booking', referenceId: completedBk.id, customerId: customers.kenjiCustomer.id, gateway: PaymentGateway.razorpay, gatewayOrderId: 'rzp_order_T360_1006', gatewayPaymentId: 'pay_RZP_1006', amountMinor: BigInt(159800), currency: 'INR', status: PaymentStatus.captured, verifiedAtUtc: new Date(Date.now() - 20 * 3600_000) },
  });
  await prisma.payment.upsert({
    where: { gatewayOrderId: 'rzp_order_T360_ORD_2004' },
    update: {},
    create: { referenceType: 'order', referenceId: nalOrder.id, customerId: customers.sampleCustomer.id, gateway: PaymentGateway.razorpay, gatewayOrderId: 'rzp_order_T360_ORD_2004', gatewayPaymentId: 'pay_RZP_2004', amountMinor: BigInt(189900), currency: 'INR', status: PaymentStatus.captured, verifiedAtUtc: new Date(Date.now() - 6 * 3600_000) },
  });
  await prisma.commission.upsert({
    where: { sourceType_sourceId: { sourceType: 'booking', sourceId: completedBk.id } },
    update: {},
    create: { sourceType: 'booking', sourceId: completedBk.id, branchId: nalandaBranch.id, guideId: anandGuide.id, grossMinor: BigInt(159800), gatewayFeeMinor: BigInt(3200), taxMinor: BigInt(14400), platformShareMinor: BigInt(23970), branchShareMinor: BigInt(102230), guideShareMinor: BigInt(16000), currency: 'INR', settlementStatus: SettlementStatus.eligible },
  });
  await prisma.commission.upsert({
    where: { sourceType_sourceId: { sourceType: 'order', sourceId: nalOrder.id } },
    update: {},
    create: { sourceType: 'order', sourceId: nalOrder.id, branchId: nalandaBranch.id, grossMinor: BigInt(189900), gatewayFeeMinor: BigInt(3800), taxMinor: BigInt(17100), platformShareMinor: BigInt(28485), branchShareMinor: BigInt(140515), currency: 'INR', settlementStatus: SettlementStatus.unsettled },
  });

  const revExists = await prisma.review.findFirst({ where: { bookingOrOrderId: completedBk.id } });
  if (!revExists) {
    await prisma.review.create({
      data: { targetType: ReviewTargetType.tour_package, targetId: khandarLivePkg.id, customerId: customers.kenjiCustomer.id, bookingOrOrderId: completedBk.id, rating: 5, comment: 'Walking among the ancient red-brick courtyards of Nalanda Khandar with Anand Shastri brought 1,500 years of history alive.', moderationStatus: 'published' },
    });
  }
  const prodRevExists = await prisma.review.findFirst({ where: { bookingOrOrderId: nalOrder.id } });
  if (!prodRevExists) {
    await prisma.review.create({
      data: { targetType: ReviewTargetType.product, targetId: stupaProd.id, customerId: customers.sampleCustomer.id, bookingOrOrderId: nalOrder.id, rating: 5, comment: 'Finely detailed Bihar terracotta stupa packaged safely from Nalanda Branch.', moderationStatus: 'published' },
    });
  }

  await prisma.coupon.upsert({
    where: { code: 'NALANDA15' },
    update: {},
    create: { code: 'NALANDA15', scope: 'india', discountType: DiscountType.percent, discountValue: 15, currency: 'INR', maxUses: 300, usedCount: 9, validFromUtc: new Date('2026-01-01T00:00:00Z'), validUntilUtc: new Date('2027-12-31T23:59:59Z'), isActive: true },
  });

  const bannerExists = await prisma.cmsBanner.findFirst({ where: { title: 'Walk the Ancient Bricks of Nalanda Khandar in 360°' } });
  if (!bannerExists) {
    await prisma.cmsBanner.create({
      data: { placement: 'hero', title: 'Walk the Ancient Bricks of Nalanda Khandar in 360°', subtitle: 'Live scholar tours across Bihar’s UNESCO Mahavihara ruins & terracotta monastery crafts.', ctaLabel: 'Explore Nalanda Khandar', ctaUrl: '/destinations/nalanda-khandar-bihar', sortOrder: 3, isActive: true },
    });
  }

  await prisma.supportTicket.upsert({
    where: { ticketCode: 'TKT-9004' },
    update: {},
    create: {
      ticketCode: 'TKT-9004', customerId: customers.sampleCustomer.id, category: 'live_stream',
      referenceId: confirmedBk.bookingCode, branchId: nalandaBranch.id, assignedStaffId: nalandaManager.id,
      priority: TicketPriority.medium, status: TicketStatus.open, subject: 'Hindi audio narration toggle for Nalanda Khandar family session',
      messagesJson: [{ sender: 'customer', text: 'Can my parents listen in Hindi during Saturday morning Sariputta Stupa tour?', at: new Date().toISOString() }],
    },
  });

  const notifExists = await prisma.notification.findFirst({ where: { staffId: nalandaManager.id } });
  if (!notifExists) {
    await prisma.notification.create({
      data: { recipientType: UserType.staff, staffId: nalandaManager.id, channel: 'in_app', templateKey: 'order.packing', title: 'New Bihar Souvenir Order T360-ORD-2004', body: 'Nalanda Terracotta Votive Stupa Miniature is queued for dispatch.' },
    });
  }
}
