import { RecommendationType } from 'src/models/recommendation/recommendation.enums';
import { z } from 'zod';

export const MAX_RECOMMENDATIONS = 10;

export const RecommendationRequestSchema = z.object({
  type: z.nativeEnum(RecommendationType).optional(),
  destination: z.string().trim().min(1).max(200).optional(),
  tripId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, 'Invalid trip id')
    .optional(),
  budget: z.number().positive().optional(),
  limit: z.number().int().min(1).max(MAX_RECOMMENDATIONS).default(5),
  /** Free-text wishes, e.g. "somewhere quiet after the conference". */
  context: z.string().trim().max(1000).optional(),
});

export type RecommendationRequest = z.infer<typeof RecommendationRequestSchema>;

export const RecommendationOutputSchema = z.object({
  recommendations: z.array(
    z.object({
      type: z.nativeEnum(RecommendationType),
      title: z.string(),
      description: z.string(),
      /** Why this fits this traveler specifically. */
      reason: z.string(),
      score: z.number(),
      estimatedPrice: z
        .object({ amount: z.number(), currency: z.string() })
        .nullable(),
    }),
  ),
});

export type RecommendationOutput = z.infer<typeof RecommendationOutputSchema>;
