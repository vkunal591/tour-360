import { z } from 'zod';
import { nonEmptyStringSchema } from '../../core/base/base.schema';

export const createHotspotSchema = z.object({
  tourPackageId: z.string().min(1),
  mediaAssetId: z.string().min(1).optional(),
  pitch: z.number(),
  yaw: z.number(),
  worldX: z.number().optional(),
  worldY: z.number().optional(),
  worldZ: z.number().optional(),
  timestampSec: z.number().int().min(0).optional(),
  title: nonEmptyStringSchema('title', 160),
  description: nonEmptyStringSchema('description', 1000),
  linkedMediaUrl: z.string().trim().optional(),
  historicalFact: z.string().trim().optional(),
});

export const updateHotspotSchema = createHotspotSchema
  .omit({ tourPackageId: true })
  .partial()
  .extend({
    mediaAssetId: z.string().min(1).nullable().optional(),
    linkedMediaUrl: z.string().trim().nullable().optional(),
    historicalFact: z.string().trim().nullable().optional(),
  });

export const triggerHotspotSpotlightSchema = z.object({
  hotspotId: z.string().min(1),
  title: nonEmptyStringSchema('title', 160),
  description: z.string().trim().optional(),
  historicalFact: z.string().trim().nullable().optional(),
  pitch: z.number().optional(),
  yaw: z.number().optional(),
});

export type CreateHotspotInput = z.infer<typeof createHotspotSchema>;
export type UpdateHotspotInput = z.infer<typeof updateHotspotSchema>;
export type TriggerHotspotSpotlightInput = z.infer<typeof triggerHotspotSpotlightSchema>;
