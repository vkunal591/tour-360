import { z } from 'zod';
import { nonEmptyStringSchema, uuidSchema } from '../../core/base/base.schema';

export const createCountrySchema = z.object({
  name: nonEmptyStringSchema('name', 120),
  isoCode: nonEmptyStringSchema('isoCode', 16),
  defaultTimezone: z.string().trim().min(1).default('UTC'),
  defaultCurrency: z.string().trim().length(3).default('USD'),
});

export const createStateSchema = z.object({
  name: nonEmptyStringSchema('name', 120),
  parentId: uuidSchema,
});

export const createCitySchema = z.object({
  name: nonEmptyStringSchema('name', 120),
  parentId: uuidSchema,
  defaultTimezone: z.string().trim().min(1).default('UTC'),
});

export type CreateCountryInput = z.infer<typeof createCountrySchema>;
export type CreateStateInput = z.infer<typeof createStateSchema>;
export type CreateCityInput = z.infer<typeof createCitySchema>;
