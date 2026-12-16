export function aggregateCommissionMetrics(
  commissions: Array<{
    currency: string;
    grossMinor: bigint | number;
    platformShareMinor: bigint | number;
    branchShareMinor: bigint | number;
    branchId: string;
    sourceType?: string;
    createdAtUtc?: Date;
    branch: {
      branchCode: string;
      name: string;
      ownershipType: string;
      country: { name: string };
      city: { name: string };
    };
  }>,
) {
  const currencyTotals = new Map<
    string,
    { grossMinor: number; platformShareMinor: number; branchShareMinor: number; count: number }
  >();
  const branchBreakdownMap = new Map<string, Record<string, unknown>>();
  const trendMap = new Map<string, number>();

  for (const c of commissions) {
    const curr = c.currency.trim();
    const gross = Number(c.grossMinor);
    const platform = Number(c.platformShareMinor);
    const branchShare = Number(c.branchShareMinor);

    const tot = currencyTotals.get(curr) ?? {
      grossMinor: 0,
      platformShareMinor: 0,
      branchShareMinor: 0,
      count: 0,
    };
    tot.grossMinor += gross;
    tot.platformShareMinor += platform;
    tot.branchShareMinor += branchShare;
    tot.count += 1;
    currencyTotals.set(curr, tot);

    if (c.createdAtUtc) {
      const dayIso = new Date(c.createdAtUtc).toISOString().slice(0, 10);
      trendMap.set(dayIso, (trendMap.get(dayIso) ?? 0) + gross);
    }

    const key = `${c.branchId}:${curr}`;
    const existing = (branchBreakdownMap.get(key) as any) ?? {
      branchId: c.branchId,
      branchCode: c.branch.branchCode,
      branchName: c.branch.name,
      ownershipType: c.branch.ownershipType,
      country: c.branch.country.name,
      city: c.branch.city.name,
      currency: curr,
      grossMinor: 0,
      platformShareMinor: 0,
      branchShareMinor: 0,
      transactions: 0,
    };
    existing.grossMinor += gross;
    existing.platformShareMinor += platform;
    existing.branchShareMinor += branchShare;
    existing.transactions += 1;
    branchBreakdownMap.set(key, existing);
  }

  return { currencyTotals, branchBreakdownMap, trendMap };
}

export function aggregateBookingAndOrderMetrics(
  recentBookings: Array<{
    bookingType: string;
    destinationId: string;
    destination?: { name: string } | null;
    packageSnapshot: unknown;
    pricingSnapshot: unknown;
  }>,
  orders: Array<{ status: string; _count: { _all: number } }>,
  commissions: Array<{ sourceType?: string; grossMinor: bigint | number }>,
) {
  const modeCounts: Record<string, { count: number; grossMinor: number }> = {
    '360': { count: 0, grossMinor: 0 },
    vr_webxr: { count: 0, grossMinor: 0 },
    '2d_normal': { count: 0, grossMinor: 0 },
    historical_interactive: { count: 0, grossMinor: 0 },
    order: { count: 0, grossMinor: 0 },
  };
  const destMap = new Map<string, { name: string; bookings: number; amountMinor: number }>();

  for (const bk of recentBookings) {
    const snap = (bk.packageSnapshot ?? {}) as Record<string, unknown>;
    const pricing = (bk.pricingSnapshot ?? {}) as Record<string, unknown>;
    const rawMode = String(snap.experienceType ?? bk.bookingType ?? '360');
    const modeKey =
      rawMode === 'vr_webxr' ||
      rawMode === '2d_normal' ||
      rawMode === 'historical_interactive'
        ? rawMode
        : '360';
    const amt = Number(pricing.totalMinor ?? 0);
    modeCounts[modeKey].count += 1;
    modeCounts[modeKey].grossMinor += amt;

    const destName = bk.destination?.name ?? 'Unknown Destination';
    const d = destMap.get(bk.destinationId) ?? { name: destName, bookings: 0, amountMinor: 0 };
    d.bookings += 1;
    d.amountMinor += amt;
    destMap.set(bk.destinationId, d);
  }

  const orderCommissions = commissions.filter((c) => c.sourceType === 'order');
  modeCounts.order.count = orders.reduce((s, o) => s + o._count._all, 0);
  modeCounts.order.grossMinor = orderCommissions.reduce((s, c) => s + Number(c.grossMinor), 0);

  return { modeCounts, destMap };
}
