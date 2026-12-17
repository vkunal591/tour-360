import { CurrencyCode } from '@tour360/shared-contracts';

export interface CommissionRow {
  id: string;
  sourceType: string;
  grossMinor: number;
  platformShareMinor: number;
  branchShareMinor: number;
  currency: CurrencyCode;
  settlementStatus: string;
  createdAtUtc?: string;
  branch?: { id: string; name: string; branchCode: string };
}

export interface RefundRow {
  id: string;
  paymentId: string;
  referenceType: string;
  amountMinor: number;
  currency: CurrencyCode;
  reason: string;
  status: string;
  createdAtUtc?: string;
}

export interface PayoutRow {
  id: string;
  recipientType: string;
  recipientId: string;
  netAmountMinor: number;
  deductionsMinor: number;
  currency: CurrencyCode;
  status: string;
  createdAtUtc?: string;
}

export interface PaymentRow {
  id: string;
  referenceType: string;
  referenceId: string;
  gateway: string;
  gatewayOrderId?: string | null;
  amountMinor: number;
  currency: CurrencyCode;
  status: string;
  createdAtUtc?: string;
  customer?: { fullName: string; email?: string } | null;
}

export interface RefundFormState {
  paymentId: string;
  refundMode: 'full' | 'partial';
  amountMinor: string;
  reason: string;
}

export const EMPTY_REFUND_FORM: RefundFormState = {
  paymentId: '',
  refundMode: 'full',
  amountMinor: '',
  reason: '',
};
