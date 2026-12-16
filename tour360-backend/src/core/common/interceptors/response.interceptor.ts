import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

function normalizeBigInts(value: unknown): unknown {
  if (typeof value === 'bigint') {
    if (
      value <= BigInt(Number.MAX_SAFE_INTEGER) &&
      value >= BigInt(Number.MIN_SAFE_INTEGER)
    ) {
      return Number(value);
    }
    return value.toString();
  }
  if (Array.isArray(value)) {
    return value.map(normalizeBigInts);
  }
  if (value && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto === Object.prototype || proto === null) {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value)) {
        out[k] = normalizeBigInts(v);
      }
      return out;
    }
  }
  return value;
}

@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((payload) => {
        const sanitized = normalizeBigInts(payload);
        if (sanitized && typeof sanitized === 'object' && 'success' in sanitized) {
          return sanitized;
        }
        return {
          success: true,
          data: sanitized,
        };
      }),
    );
  }
}
