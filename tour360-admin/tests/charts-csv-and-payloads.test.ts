import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAdminDonutSlices,
  buildAdminTrendPoints,
} from '../src/features/dashboard/helpers/dashboardCharts.helper';
import {
  buildPackagePayload,
  buildSessionPayload,
} from '../src/features/destinations/helpers/destinationsPayload.helper';
import { buildReportCsvContent } from '../src/features/reports/helpers/reportsCsv.helper';

const formatMock = (minor: number, c: string) => `${c}:${minor}`;

test('buildAdminDonutSlices filters by primaryCurrency in branch origin mode', () => {
  const slices = buildAdminDonutSlices(
    'By Branch Origin',
    {
      branchBreakdown: [
        { branchId: '1', branchName: 'Agra', ownershipType: 'company_owned', grossMinor: 10000, currency: 'INR' },
        { branchId: '2', branchName: 'NYC', ownershipType: 'franchise', grossMinor: 500, currency: 'USD' },
      ],
    },
    formatMock,
    'INR',
  );
  assert.equal(slices.length, 1);
  assert.equal(slices[0].label, 'Company Branch');
  assert.equal(slices[0].percentage, 100);
});

test('buildAdminTrendPoints honors Last 7 Days slice', () => {
  const dailyTrend = Array.from({ length: 12 }, (_, i) => ({
    date: `2026-01-${String(i + 1).padStart(2, '0')}`,
    grossMinor: (i + 1) * 1000,
  }));
  const pts = buildAdminTrendPoints({ dailyTrend }, 'Last 7 Days', formatMock, 'INR');
  assert.equal(pts.length, 7);
  assert.equal(pts[0].label, '01-06');
});

test('buildReportCsvContent quotes cells and neutralizes formula prefixes', () => {
  const { fileName, content } = buildReportCsvContent(
    'audit',
    [
      {
        id: '1',
        action: '=CMD("evil")',
        resourceType: 'booking',
        resourceId: '+123',
        actorType: 'staff',
        actorRole: '@admin',
        createdAtUtc: '2026-12-17T00:00:00Z',
      },
    ],
    [],
  );
  assert.equal(fileName, 'tour360-audit-logs.csv');
  assert.ok(content.includes('"\'=CMD(""evil"")"'));
  assert.ok(content.includes('"\'+123"'));
  assert.ok(content.includes('"\'@admin"'));
});

test('payload helpers validate session startLocalIso and package regionalPrices JSON', () => {
  const fakePkg = {
    id: 'p1',
    title: 'Walk',
    experienceType: '360',
    deliveryMode: 'live',
    durationMinutes: 45,
    basePriceMinor: 5000,
    baseCurrency: 'INR',
    approvalStatus: 'draft',
    destinationId: 'd1',
  };

  assert.throws(
    () =>
      buildSessionPayload(
        { packageId: 'p1', branchId: 'b1', guideId: '', startLocalIso: '', capacity: '10' },
        [fakePkg],
      ),
    /valid session start/i,
  );

  const built = buildSessionPayload(
    {
      packageId: 'p1',
      branchId: 'b1',
      guideId: '',
      startLocalIso: '2026-12-20T10:00:00.000Z',
      capacity: '15',
    },
    [fakePkg],
  );
  assert.equal(built.endAtUtc, '2026-12-20T10:45:00.000Z');
  assert.equal(built.capacityTotal, 15);

  assert.throws(
    () =>
      buildPackagePayload({
        destinationId: 'd1',
        title: 'Test',
        experienceType: '360',
        deliveryMode: 'live',
        bookingModes: ['public'],
        basePriceMinor: 1000,
        baseCurrency: 'INR',
        duration: '60',
        minParticipants: '1',
        maxParticipants: '10',
        pricingModel: 'per_person',
        regionalPrices: '{"not":"array"}',
        languages: 'en',
        inclusions: '',
        exclusions: '',
        cancelHours: '',
        cancelNote: '',
      }),
    /JSON array/i,
  );
});
