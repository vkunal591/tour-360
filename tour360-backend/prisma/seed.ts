import { PrismaClient } from '@prisma/client';
import { seedAuditAndConfig } from './seeds/audit-notifications.seed';
import { seedBookings } from './seeds/bookings.seed';
import { seedNalandaKhandarCommerce } from './seeds/nalanda-khandar-commerce.seed';
import { seedNalandaKhandarSetup } from './seeds/nalanda-khandar-setup.seed';
import { seedBranches } from './seeds/branches.seed';
import { seedCustomers } from './seeds/customers.seed';
import { seedDestinations } from './seeds/destinations.seed';
import { seedGeo } from './seeds/geo.seed';
import { seedGuides } from './seeds/guides.seed';
import { seedOperations } from './seeds/operations.seed';
import { seedOrders } from './seeds/orders.seed';
import { seedPaymentsAndLedger } from './seeds/payments.seed';
import { buildIndiaExtraCatalog } from './seeds/products-extra-india.seed';
import { buildRomeExtraCatalog } from './seeds/products-extra-rome.seed';
import { seedProducts } from './seeds/products.seed';
import { seedRbac } from './seeds/rbac.seed';
import { seedSessionsAndMedia } from './seeds/sessions-media.seed';
import { seedStaff } from './seeds/staff.seed';
import { seedTourPackages } from './seeds/tours.seed';

const prisma = new PrismaClient();

async function main() {
  const roleIdBySlug = await seedRbac(prisma);
  const geo = await seedGeo(prisma);
  const branches = await seedBranches(prisma, geo);
  const staff = await seedStaff(prisma, geo, branches, roleIdBySlug);
  const customers = await seedCustomers(prisma);
  const guides = await seedGuides(prisma, branches);
  const dests = await seedDestinations(prisma, geo, branches, staff);
  const pkgs = await seedTourPackages(prisma, dests, branches);
  const sessions = await seedSessionsAndMedia(prisma, dests, branches, guides, pkgs);
  const bookings = await seedBookings(prisma, customers, dests, pkgs, sessions, branches, guides);
  const products = await seedProducts(prisma, dests, branches, buildIndiaExtraCatalog, buildRomeExtraCatalog);
  const orders = await seedOrders(prisma, customers, branches, products);
  const payments = await seedPaymentsAndLedger(prisma, customers, branches, guides, staff, bookings, orders);

  await seedOperations(prisma, customers, branches, staff, bookings, pkgs, products, orders);
  await seedAuditAndConfig(prisma, branches, staff, dests, products, payments, guides, customers);
  const nalandaSetup = await seedNalandaKhandarSetup(prisma, geo, roleIdBySlug);
  await seedNalandaKhandarCommerce(prisma, customers, nalandaSetup);

  console.log('Comprehensive demo dataset seeded across all Tour360 actors, Bihar Nalanda Khandar & modules.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
