import { GeoNodeType, PrismaClient } from '@prisma/client';

async function ensureGeoNode(
  prisma: PrismaClient,
  params: {
    nodeType: GeoNodeType;
    name: string;
    isoCode?: string;
    parentId?: string;
    defaultTimezone: string;
    defaultCurrency: string;
  },
) {
  const existing = await prisma.geoNode.findFirst({
    where: {
      nodeType: params.nodeType,
      name: params.name,
      ...(params.parentId ? { parentId: params.parentId } : {}),
    },
  });
  if (existing) return existing;
  return prisma.geoNode.create({ data: params });
}

export async function seedGeo(prisma: PrismaClient) {
  const inTz = 'Asia/Kolkata';
  const itTz = 'Europe/Rome';
  const jpTz = 'Asia/Tokyo';

  const india = await ensureGeoNode(prisma, {
    nodeType: 'country', name: 'India', isoCode: 'IN', defaultTimezone: inTz, defaultCurrency: 'INR',
  });
  const up = await ensureGeoNode(prisma, {
    nodeType: 'state', name: 'Uttar Pradesh', parentId: india.id, defaultTimezone: inTz, defaultCurrency: 'INR',
  });
  const agra = await ensureGeoNode(prisma, {
    nodeType: 'city', name: 'Agra', parentId: up.id, defaultTimezone: inTz, defaultCurrency: 'INR',
  });
  const rajasthan = await ensureGeoNode(prisma, {
    nodeType: 'state', name: 'Rajasthan', parentId: india.id, defaultTimezone: inTz, defaultCurrency: 'INR',
  });
  const jaipur = await ensureGeoNode(prisma, {
    nodeType: 'city', name: 'Jaipur', parentId: rajasthan.id, defaultTimezone: inTz, defaultCurrency: 'INR',
  });
  const bihar = await ensureGeoNode(prisma, {
    nodeType: 'state', name: 'Bihar', parentId: india.id, defaultTimezone: inTz, defaultCurrency: 'INR',
  });
  const nalanda = await ensureGeoNode(prisma, {
    nodeType: 'city', name: 'Nalanda', parentId: bihar.id, defaultTimezone: inTz, defaultCurrency: 'INR',
  });
  const rajgir = await ensureGeoNode(prisma, {
    nodeType: 'city', name: 'Rajgir', parentId: bihar.id, defaultTimezone: inTz, defaultCurrency: 'INR',
  });

  const italy = await ensureGeoNode(prisma, {
    nodeType: 'country', name: 'Italy', isoCode: 'IT', defaultTimezone: itTz, defaultCurrency: 'EUR',
  });
  const lazio = await ensureGeoNode(prisma, {
    nodeType: 'state', name: 'Lazio', parentId: italy.id, defaultTimezone: itTz, defaultCurrency: 'EUR',
  });
  const rome = await ensureGeoNode(prisma, {
    nodeType: 'city', name: 'Rome', parentId: lazio.id, defaultTimezone: itTz, defaultCurrency: 'EUR',
  });

  const japan = await ensureGeoNode(prisma, {
    nodeType: 'country', name: 'Japan', isoCode: 'JP', defaultTimezone: jpTz, defaultCurrency: 'JPY',
  });
  const kyotoPref = await ensureGeoNode(prisma, {
    nodeType: 'state', name: 'Kyoto Prefecture', parentId: japan.id, defaultTimezone: jpTz, defaultCurrency: 'JPY',
  });
  const kyotoCity = await ensureGeoNode(prisma, {
    nodeType: 'city', name: 'Kyoto', parentId: kyotoPref.id, defaultTimezone: jpTz, defaultCurrency: 'JPY',
  });

  return { india, up, agra, rajasthan, jaipur, bihar, nalanda, rajgir, italy, lazio, rome, japan, kyotoPref, kyotoCity };
}

export type SeededGeo = Awaited<ReturnType<typeof seedGeo>>;
