import { FilmingPermissionStatus } from '@prisma/client';
import { z } from 'zod';
import { nonEmptyStringSchema } from '../../core/base/base.schema';

export const createHeadOfficeDestinationSchema = z.object({
  name: nonEmptyStringSchema('name', 160),
  countryId: z.string().min(1),
  stateId: z.string().min(1),
  cityId: z.string().min(1),
  timezone: nonEmptyStringSchema('timezone', 80),
  categories: z.array(z.string()).min(1),
  summary: nonEmptyStringSchema('summary', 5000),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  historyTimeline: z.array(z.unknown()).optional(),
  attractions: z.array(z.string()).optional(),
  publishImmediately: z.boolean().optional(),
  isTrending: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

export const updateAdminDestinationSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  slug: z.string().trim().min(1).max(180).optional(),
  countryId: z.string().min(1).optional(),
  stateId: z.string().min(1).optional(),
  cityId: z.string().min(1).optional(),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  timezone: z.string().trim().min(1).optional(),
  categories: z.array(z.string()).optional(),
  summary: z.string().trim().optional(),
  historyTimeline: z.array(z.unknown()).optional(),
  attractions: z.array(z.unknown()).optional(),
  filmingPermissionStatus: z.nativeEnum(FilmingPermissionStatus).optional(),
  isTrending: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

export type CreateHeadOfficeDestinationInput = z.infer<
  typeof createHeadOfficeDestinationSchema
>;
export type UpdateAdminDestinationInput = z.infer<
  typeof updateAdminDestinationSchema
>;
