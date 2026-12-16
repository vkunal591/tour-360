import { BadRequestException } from '@nestjs/common';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { z } from 'zod';

export const uuidSchema = z.string().uuid('Invalid UUID format');

export const nonEmptyStringSchema = (label: string, max = 255) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

export interface SafeParseable<TOutput = any> {
  safeParse(input: unknown):
    | { success: true; data: TOutput }
    | { success: false; error: { flatten(): { fieldErrors: unknown } } };
}

/**
 * Parses input against any Zod v3/v4 schema and throws a standardized BadRequestException on failure.
 */
export function parseWithSchema<TSchema extends SafeParseable>(
  schema: TSchema,
  input: unknown,
  message = 'Validation failed',
): TSchema extends SafeParseable<infer TOut> ? TOut : any {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new BadRequestException({
      code: ERROR_CODES.VALIDATION_FAILED,
      message,
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }
  return parsed.data;
}
