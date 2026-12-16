import { BookingCreateValues } from '@tour360/shared-contracts';

export type {
  BranchQuoteActivityInput,
  QuoteBookingInput,
} from './bookings.schema';

export type CreateBookingInput = BookingCreateValues & { startAtUtc?: string };
