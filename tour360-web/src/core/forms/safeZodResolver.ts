import { zodResolver } from '@hookform/resolvers/zod';
import type { FieldValues, Resolver } from 'react-hook-form';

/**
 * Bridges Zod v4 schemas from `@tour360/shared-contracts` with `@hookform/resolvers/zod`.
 */
export function safeZodResolver<TFieldValues extends FieldValues>(schema: unknown): Resolver<TFieldValues> {
  return zodResolver(schema as Parameters<typeof zodResolver>[0]) as unknown as Resolver<TFieldValues>;
}
