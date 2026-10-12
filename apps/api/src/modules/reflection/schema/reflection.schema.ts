import { ReflectionMood } from 'src/models/reflection/reflection.enums';
import { z } from 'zod';

const OBJECT_ID = /^[a-f\d]{24}$/i;

const list = z.array(z.string().trim().min(1).max(500)).max(20).default([]);

export const CreateReflectionSchema = z.object({
  tripId: z.string().regex(OBJECT_ID, 'Invalid trip id'),
  title: z.string().trim().min(1).max(200),
  summary: z.string().trim().min(1).max(4000),
  mood: z.nativeEnum(ReflectionMood).default(ReflectionMood.UNKNOWN),
  highlights: list,
  recommendations: list,
  observations: list,
  rating: z.number().int().min(1).max(5).optional(),
  /** Whether the traveler wrote it or accepted a draft from Voyager. */
  generatedBy: z.enum(['user', 'ai']).default('user'),
});

/** Ownership and provenance fields (userId, tripId, generatedBy) are fixed. */
export const UpdateReflectionSchema = CreateReflectionSchema.omit({
  tripId: true,
  generatedBy: true,
}).partial();

export type CreateReflectionInput = z.infer<typeof CreateReflectionSchema>;
export type UpdateReflectionInput = z.infer<typeof UpdateReflectionSchema>;
