export interface CurrencyMeta {
  code: 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'JPY';
  symbol: string;
  name: string;
  minorUnitDigits: number;
  defaultGateway: 'razorpay' | 'stripe';
}

export const CURRENCIES: Record<CurrencyMeta['code'], CurrencyMeta> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    name: 'Indian Rupee',
    minorUnitDigits: 2,
    defaultGateway: 'razorpay',
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    minorUnitDigits: 2,
    defaultGateway: 'stripe',
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    minorUnitDigits: 2,
    defaultGateway: 'stripe',
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    minorUnitDigits: 2,
    defaultGateway: 'stripe',
  },
  AED: {
    code: 'AED',
    symbol: 'د.إ',
    name: 'UAE Dirham',
    minorUnitDigits: 2,
    defaultGateway: 'stripe',
  },
  JPY: {
    code: 'JPY',
    symbol: '¥',
    name: 'Japanese Yen',
    minorUnitDigits: 0,
    defaultGateway: 'stripe',
  },
};

export type CurrencyCode = keyof typeof CURRENCIES;
export const SUPPORTED_CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[];
export const DEFAULT_CURRENCY: CurrencyCode = 'USD';

/**
 * Formats integer minor units using Intl.NumberFormat without float math drift.
 */
export function formatMoney(
  amountMinor: number,
  currency: CurrencyCode = DEFAULT_CURRENCY,
  locale = 'en-US',
): string {
  const meta = CURRENCIES[currency] ?? CURRENCIES[DEFAULT_CURRENCY];
  const divisor = 10 ** meta.minorUnitDigits;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: meta.minorUnitDigits,
    maximumFractionDigits: meta.minorUnitDigits,
  }).format(amountMinor / divisor);
}

/**
 * Converts a decimal major-unit string (e.g. "999.50") to integer minor units (99950)
 * using string splitting instead of floating-point multiplication.
 */
export function toMinorUnits(majorValue: string | number, currency: CurrencyCode): number {
  const meta = CURRENCIES[currency] ?? CURRENCIES[DEFAULT_CURRENCY];
  const raw = String(majorValue).trim();
  if (!raw || Number.isNaN(Number(raw))) return 0;
  const negative = raw.startsWith('-');
  const unsigned = negative ? raw.slice(1) : raw;
  const [wholePart = '0', fracPart = ''] = unsigned.split('.');
  const paddedFrac = fracPart.padEnd(meta.minorUnitDigits, '0').slice(0, meta.minorUnitDigits);
  const combined = Number(`${wholePart}${paddedFrac}`);
  return negative ? -combined : combined;
}

export function toMajorUnitsString(amountMinor: number, currency: CurrencyCode): string {
  const meta = CURRENCIES[currency] ?? CURRENCIES[DEFAULT_CURRENCY];
  if (meta.minorUnitDigits === 0) return String(Math.trunc(amountMinor));
  const negative = amountMinor < 0;
  const absStr = String(Math.abs(Math.trunc(amountMinor))).padStart(meta.minorUnitDigits + 1, '0');
  const splitIdx = absStr.length - meta.minorUnitDigits;
  const formatted = `${absStr.slice(0, splitIdx)}.${absStr.slice(splitIdx)}`;
  return negative ? `-${formatted}` : formatted;
}
