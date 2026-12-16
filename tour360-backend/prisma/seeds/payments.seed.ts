import {
  PaymentGateway,
  PaymentStatus,
  PayoutStatus,
  PrismaClient,
  RefundStatus,
  SettlementStatus,
} from '@prisma/client';
import { SeededBookings } from './bookings.seed';
import { SeededBranches } from './branches.seed';
import { SeededCustomers } from './customers.seed';
import { SeededGuides } from './guides.seed';
import { SeededOrders } from './orders.seed';
import { SeededStaff } from './staff.seed';

export async function seedPaymentsAndLedger(
  prisma: PrismaClient,
  customers: SeededCustomers,
  branches: SeededBranches,
  guides: SeededGuides,
  staff: SeededStaff,
  bookings: SeededBookings,
  orders: SeededOrders,
) {
  const bookingPayment = await prisma.payment.upsert({
    where: { gatewayOrderId: 'rzp_order_T360_1001' },
    update: {},
    create: {
      referenceType: 'booking',
      referenceId: bookings.confirmedBooking.id,
      customerId: customers.sampleCustomer.id,
      gateway: PaymentGateway.razorpay,
      gatewayOrderId: 'rzp_order_T360_1001',
      gatewayPaymentId: 'pay_RZP_1001',
      amountMinor: BigInt(199800),
      currency: 'INR',
      status: PaymentStatus.captured,
      verifiedAtUtc: new Date(),
    },
  });

  await prisma.payment.upsert({
    where: { gatewayOrderId: 'pi_stripe_T360_1003' },
    update: {},
    create: {
      referenceType: 'booking',
      referenceId: bookings.completedBooking.id,
      customerId: customers.elenaCustomer.id,
      gateway: PaymentGateway.stripe,
      gatewayOrderId: 'pi_stripe_T360_1003',
      gatewayPaymentId: 'ch_stripe_1003',
      amountMinor: BigInt(5800),
      currency: 'EUR',
      status: PaymentStatus.captured,
      verifiedAtUtc: new Date(Date.now() - 28 * 3600_000),
    },
  });

  const orderPayment = await prisma.payment.upsert({
    where: { gatewayOrderId: 'rzp_order_T360_ORD_2001' },
    update: {},
    create: {
      referenceType: 'order',
      referenceId: orders.agraOrder.id,
      customerId: customers.sampleCustomer.id,
      gateway: PaymentGateway.razorpay,
      gatewayOrderId: 'rzp_order_T360_ORD_2001',
      gatewayPaymentId: 'pay_RZP_2001',
      amountMinor: BigInt(3900),
      currency: 'USD',
      status: PaymentStatus.captured,
      verifiedAtUtc: new Date(),
    },
  });

  const existingRefund = await prisma.refund.findFirst({ where: { paymentId: orderPayment.id } });
  if (!existingRefund) {
    await prisma.refund.create({
      data: {
        paymentId: orderPayment.id,
        referenceType: 'order',
        referenceId: orders.agraOrder.id,
        requestedByStaffId: staff.branchManagerUser.id,
        amountMinor: BigInt(1000),
        currency: 'USD',
        reason: 'Partial gift-wrap damage goodwill credit',
        policyApplied: 'standard_partial_credit',
        status: RefundStatus.requested,
      },
    });
  }

  const agraComm = await prisma.commission.upsert({
    where: { sourceType_sourceId: { sourceType: 'booking', sourceId: bookings.confirmedBooking.id } },
    update: {},
    create: {
      sourceType: 'booking',
      sourceId: bookings.confirmedBooking.id,
      branchId: branches.agraBranch.id,
      guideId: guides.arjunGuide.id,
      grossMinor: BigInt(199800),
      gatewayFeeMinor: BigInt(4000),
      taxMinor: BigInt(18000),
      platformShareMinor: BigInt(29970),
      branchShareMinor: BigInt(127830),
      guideShareMinor: BigInt(20000),
      currency: 'INR',
      settlementStatus: SettlementStatus.eligible,
    },
  });

  const romeComm = await prisma.commission.upsert({
    where: { sourceType_sourceId: { sourceType: 'booking', sourceId: bookings.completedBooking.id } },
    update: {},
    create: {
      sourceType: 'booking',
      sourceId: bookings.completedBooking.id,
      branchId: branches.romeBranch.id,
      guideId: guides.marcoGuide.id,
      grossMinor: BigInt(5800),
      gatewayFeeMinor: BigInt(170),
      taxMinor: BigInt(500),
      platformShareMinor: BigInt(870),
      branchShareMinor: BigInt(3660),
      guideShareMinor: BigInt(600),
      currency: 'EUR',
      settlementStatus: SettlementStatus.settled,
    },
  });

  await prisma.commission.upsert({
    where: { sourceType_sourceId: { sourceType: 'order', sourceId: orders.agraOrder.id } },
    update: {},
    create: {
      sourceType: 'order',
      sourceId: orders.agraOrder.id,
      branchId: branches.agraBranch.id,
      grossMinor: BigInt(3900),
      gatewayFeeMinor: BigInt(110),
      taxMinor: BigInt(350),
      platformShareMinor: BigInt(585),
      branchShareMinor: BigInt(2855),
      currency: 'USD',
      settlementStatus: SettlementStatus.unsettled,
    },
  });

  const existingAgraPayout = await prisma.payout.findFirst({
    where: { recipientType: 'branch', recipientId: branches.agraBranch.id },
  });
  if (!existingAgraPayout) {
    const agraPayout = await prisma.payout.create({
      data: {
        recipientType: 'branch',
        recipientId: branches.agraBranch.id,
        periodStartUtc: new Date(Date.now() - 7 * 86400_000),
        periodEndUtc: new Date(),
        deductionsMinor: BigInt(0),
        netAmountMinor: agraComm.branchShareMinor,
        currency: 'INR',
        status: PayoutStatus.pending_approval,
      },
    });
    await prisma.payoutCommission.create({ data: { payoutId: agraPayout.id, commissionId: agraComm.id } });
  }

  const existingRomePayout = await prisma.payout.findFirst({
    where: { recipientType: 'branch', recipientId: branches.romeBranch.id },
  });
  if (!existingRomePayout) {
    const romePayout = await prisma.payout.create({
      data: {
        recipientType: 'branch',
        recipientId: branches.romeBranch.id,
        periodStartUtc: new Date(Date.now() - 14 * 86400_000),
        periodEndUtc: new Date(Date.now() - 1 * 86400_000),
        deductionsMinor: BigInt(0),
        netAmountMinor: romeComm.branchShareMinor,
        currency: 'EUR',
        status: PayoutStatus.paid,
        approvedByStaffId: staff.superAdmin.id,
      },
    });
    await prisma.payoutCommission.create({ data: { payoutId: romePayout.id, commissionId: romeComm.id } });
  }

  return { bookingPayment };
}

export type SeededPayments = Awaited<ReturnType<typeof seedPaymentsAndLedger>>;
