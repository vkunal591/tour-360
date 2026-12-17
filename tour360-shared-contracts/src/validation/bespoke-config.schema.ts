import { z } from 'zod';
import { DEFAULT_BESPOKE_FORM_CONFIG } from '../constants/bespokeFormConfig';

const idSchema = z.string().trim().min(1).max(64).regex(/^[a-z0-9_-]+$/);

export const bespokeFormSchema = z.object({
  sectionTitle: z.string().trim().min(1).max(160).default(DEFAULT_BESPOKE_FORM_CONFIG.sectionTitle),
  sectionSubtitle: z.string().trim().max(400).default(DEFAULT_BESPOKE_FORM_CONFIG.sectionSubtitle),
  ctaLabel: z.string().trim().min(1).max(60).default(DEFAULT_BESPOKE_FORM_CONFIG.ctaLabel),
  notesPlaceholder: z.string().trim().max(240).default(DEFAULT_BESPOKE_FORM_CONFIG.notesPlaceholder),
  couponPlaceholder: z.string().trim().max(120).default(DEFAULT_BESPOKE_FORM_CONFIG.couponPlaceholder),
  maxGuests: z.coerce.number().int().min(1).max(100).default(DEFAULT_BESPOKE_FORM_CONFIG.maxGuests),
  customFeeMinor: z.coerce.number().int().min(0).max(5000000).default(DEFAULT_BESPOKE_FORM_CONFIG.customFeeMinor),
  allowTravelerNameEdit: z.boolean().default(DEFAULT_BESPOKE_FORM_CONFIG.allowTravelerNameEdit),
  sessionModes: z
    .array(
      z.object({
        id: z.enum(['private', 'family', 'group', 'custom']),
        label: z.string().trim().min(1).max(40),
        enabled: z.boolean(),
      }),
    )
    .min(1)
    .max(6)
    .default(DEFAULT_BESPOKE_FORM_CONFIG.sessionModes),
  timeWindows: z
    .array(
      z.object({
        id: idSchema,
        label: z.string().trim().min(1).max(40),
        startTimeUtc: z.string().trim().regex(/^\d{2}:\d{2}$/),
        enabled: z.boolean(),
      }),
    )
    .min(1)
    .max(12)
    .default(DEFAULT_BESPOKE_FORM_CONFIG.timeWindows),
  pacingStyles: z
    .array(
      z.object({
        id: idSchema,
        label: z.string().trim().min(1).max(50),
        enabled: z.boolean(),
      }),
    )
    .min(1)
    .max(12)
    .default(DEFAULT_BESPOKE_FORM_CONFIG.pacingStyles),
  customActivityOptions: z
    .array(
      z.object({
        id: idSchema,
        label: z.string().trim().min(1).max(80),
        extraMinor: z.coerce.number().int().min(0).max(5000000),
        enabled: z.boolean(),
      }),
    )
    .max(20)
    .default(DEFAULT_BESPOKE_FORM_CONFIG.customActivityOptions),
});
