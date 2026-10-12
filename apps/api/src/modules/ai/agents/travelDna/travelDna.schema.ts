import { TravelDNACategory } from 'src/models/travelDNA/travelDNA.enums';
import { z } from 'zod';

export const TravelDNARequestSchema = z.object({});

export type TravelDNARequest = z.infer<typeof TravelDNARequestSchema>;

export const TravelDNAOutputSchema = z.object({
  traits: z.array(
    z.object({
      category: z.nativeEnum(TravelDNACategory),
      score: z.number(),
      /** The remembered experience or preference behind the score. */
      evidence: z.string(),
    }),
  ),
});

export type TravelDNAOutput = z.infer<typeof TravelDNAOutputSchema>;
