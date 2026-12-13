import { UnauthorizedException } from '@nestjs/common';
import { PaymentGateway, PaymentStatus } from '@prisma/client';
import {
  CURRENCIES,
  formatMoney,
  SHARED_MESSAGES,
  toMajorUnitsString,
  toMinorUnits,
} from '@tour360/shared-contracts';
import { HealthController } from '../src/modules/health/health.controller';
import { PaymentsService } from '../src/modules/payments/payments.service';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === 'object' && !Array.isArray(v)
      ? flattenKeys(v as Record<string, unknown>, key)
      : [key];
  });
}

describe('Sprint 11 Launch Readiness: i18n, Multi-Currency Edge Cases, Health & Security', () => {
  it('maintains exact minor-unit conversion without float drift across 0-decimal JPY and 2-decimal INR/USD', () => {
    expect(toMinorUnits('999.50', 'INR')).toBe(99950);
    expect(toMajorUnitsString(99950, 'INR')).toBe('999.50');
    expect(toMinorUnits('1500', 'JPY')).toBe(1500);
    expect(toMajorUnitsString(1500, 'JPY')).toBe('1500');
    expect(CURRENCIES.JPY.minorUnitDigits).toBe(0);
    expect(formatMoney(1500, 'JPY', 'en-US')).toContain('1,500');
    expect(formatMoney(99950, 'USD', 'en-US')).toContain('999.50');
  });

  it('guarantees full i18n key parity between en and hi locale dictionaries', () => {
    const enKeys = flattenKeys(SHARED_MESSAGES.en as unknown as Record<string, unknown>).sort();
    const hiKeys = flattenKeys(SHARED_MESSAGES.hi as unknown as Record<string, unknown>).sort();
    expect(hiKeys).toEqual(enKeys);
  });

  it('rejects unsigned or tampered webhook calls and reports DB+Redis readiness cleanly', async () => {
    const service = new PaymentsService({
      payment: { findUnique: jest.fn().mockResolvedValue({ status: PaymentStatus.created }) },
    } as any);

    await expect(
      service.handleWebhook(PaymentGateway.stripe, '{"eventId":"e1"}', '', {
        eventId: 'e1',
        gatewayOrderId: 'pi_1',
        gatewayPaymentId: 'ch_1',
      }),
    ).rejects.toThrow(UnauthorizedException);

    const mockPrisma: any = { $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]) };
    const mockRedis: any = { get: jest.fn().mockResolvedValue(null) };
    const prevSkipDb = process.env.SKIP_DB_CONNECT;
    const prevSkipRedis = process.env.SKIP_REDIS_CONNECT;
    delete process.env.SKIP_DB_CONNECT;
    delete process.env.SKIP_REDIS_CONNECT;

    const health = new HealthController(mockPrisma, mockRedis);
    const live = health.live();
    const ready = await health.ready();

    process.env.SKIP_DB_CONNECT = prevSkipDb;
    process.env.SKIP_REDIS_CONNECT = prevSkipRedis;

    expect(live.status).toBe('ok');
    expect(ready.status).toBe('ready');
    expect(ready.db).toBe('connected');
    expect(ready.cache).toBe('connected');
  });
});
