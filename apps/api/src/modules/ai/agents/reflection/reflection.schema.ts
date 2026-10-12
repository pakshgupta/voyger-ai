import { ReflectionMood } from 'src/models/reflection/reflection.enums';
import { z } from 'zod';

export const ReflectionRequestSchema = z.object({
  tripId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid trip id'),
  /** What the traveler remembers; the only source the reflection may use. */
  notes: z.string().trim().min(1).max(4000),
  rating: z.number().int().min(1).max(5).optional(),
});

export type ReflectionRequest = z.infer<typeof ReflectionRequestSchema>;

/** Draft reflection; shaped to be saved through ReflectionService. */
export const ReflectionOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  mood: z.nativeEnum(ReflectionMood),
  highlights: z.array(z.string()),
  recommendations: z.array(z.string()),
  observations: z.array(z.string()),
});

export type ReflectionOutput = z.infer<typeof ReflectionOutputSchema>;
