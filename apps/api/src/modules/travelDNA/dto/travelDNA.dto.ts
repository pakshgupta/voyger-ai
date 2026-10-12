import { TravelDNACategory } from 'src/models/travelDNA/travelDNA.enums';
import { z } from 'zod';

export const TravelDNATraitSchema = z.object({
  category: z.nativeEnum(TravelDNACategory),
  score: z.number().min(0).max(100),
});

export const TravelDNASchema = z.object({
  userId: z.string().min(1),
  traits: z.array(TravelDNATraitSchema).default([]),
  version: z.number().int().positive().optional(),
  lastCalculatedAt: z.coerce.date().optional(),
});

export type TravelDNADto = z.infer<typeof TravelDNASchema>;

export type TravelDNATraitDto = z.infer<typeof TravelDNATraitSchema>;

/** Replace the whole set of traits; each category may appear once. */
export const UpsertTravelDNASchema = z.object({
  traits: z
    .array(TravelDNATraitSchema)
    .max(Object.values(TravelDNACategory).length)
    .refine(
      (traits) => new Set(traits.map((t) => t.category)).size === traits.length,
      'Each category can only appear once.',
    ),
});

export type UpsertTravelDNADto = z.infer<typeof UpsertTravelDNASchema>;
